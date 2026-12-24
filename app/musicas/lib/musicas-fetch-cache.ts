"use client";

/** Cache em memória no client — evita refetch lento ao voltar/navegar no acervo. */
type CacheEntry = {
  expiresAt: number;
  body: unknown;
};

const store = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<unknown>>();
const DEFAULT_TTL_MS = 5 * 60_000;

export function peekMusicasCache<T>(key: string): T | null {
  const hit = store.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    store.delete(key);
    return null;
  }
  return hit.body as T;
}

export function setMusicasCache(key: string, body: unknown, ttlMs = DEFAULT_TTL_MS) {
  store.set(key, { body, expiresAt: Date.now() + ttlMs });
}

export function clearMusicasCache(prefix?: string) {
  if (!prefix) {
    store.clear();
    inFlight.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
  for (const key of inFlight.keys()) {
    if (key.startsWith(prefix)) inFlight.delete(key);
  }
}

type FetchOptions = {
  forceRefresh?: boolean;
  ttlMs?: number;
};

/** GET com cache local e deduplicação in-flight; `forceRefresh` ignora e limpa a entrada. */
export async function fetchMusicasJson<T>(url: string, options: FetchOptions = {}): Promise<T> {
  const key = url;
  if (options.forceRefresh) {
    store.delete(key);
    inFlight.delete(key);
  } else {
    const cached = peekMusicasCache<T>(key);
    if (cached != null) return cached;
    const pending = inFlight.get(key) as Promise<T> | undefined;
    if (pending) return pending;
  }

  const request = (async (): Promise<T> => {
    let res: Response | null = null;
    // 502/503 podem vir do proxy antes de o Route Handler conseguir responder.
    // Em vez de quebrar o infinite scroll imediatamente, tenta novamente duas vezes.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        res = await fetch(url, {
          cache: options.forceRefresh ? "no-store" : "default",
        });
      } catch (error) {
        if (attempt === 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
        continue;
      }

      const status = res.status;
      if (status !== 429 && status !== 502 && status !== 503 && status !== 504) break;
      if (attempt < 2) {
        await new Promise((resolve) =>
          setTimeout(resolve, status === 429 ? 1200 * (attempt + 1) : 700 * (attempt + 1)),
        );
      }
    }

    if (!res) {
      throw new Error("A API não respondeu.");
    }

    const response = res;
    const contentType = response.headers.get("content-type") ?? "";
    let body: T & { error?: string };
    if (contentType.includes("application/json")) {
      body = (await response.json()) as T & { error?: string };
    } else {
      await response.text();
      const status = response.status ? `Erro ${response.status}` : "Resposta inválida";
      throw new Error(
        response.ok
          ? `${status}: a API retornou conteúdo não-JSON.`
          : `${status}: a API retornou uma página HTML em vez de JSON.`,
      );
    }
    if (!response.ok) {
      throw new Error((body as { error?: string }).error ?? `Erro ${response.status}`);
    }
    setMusicasCache(key, body, options.ttlMs);
    return body;
  })();

  inFlight.set(key, request);
  try {
    return await request;
  } finally {
    if (inFlight.get(key) === request) {
      inFlight.delete(key);
    }
  }
}

/** Prefetch em background (hover / pointerDown de links do acervo). */
export function prefetchMusicasJson(url: string) {
  if (peekMusicasCache(url) || inFlight.has(url)) return;
  void fetchMusicasJson(url).catch(() => {});
}
