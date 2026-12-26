"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Disc3,
  FolderOpen,
  Grid2X2,
  Headphones,
  List,
  Music2,
  Play,
  RefreshCw,
} from "lucide-react";
import type { VipMusicCatalogItem, VipMusicFolder } from "../../lib/vip-music-catalog";
import type { VipMusicHomeSnapshot } from "../../lib/vip-music-home";
import {
  displayFolderName,
  folderHref,
  parseMonthStatus,
  slugifyFolderName,
} from "../../lib/vip-music-slugs";
import {
  clearMusicasCache,
  fetchMusicasJson,
  peekMusicasCache,
  prefetchMusicasJson,
} from "../lib/musicas-fetch-cache";
import { monthsReadKey } from "../lib/read-state";
import { useNewFolderHighlights } from "../lib/use-new-folder-highlights";
import { autoSyncDriveOnEnter, readLastAutoSync } from "../lib/auto-drive-sync";
import { AtualizacoesNatalBanner } from "./AtualizacoesNatalBanner";
import { GoogleDriveFolderButton } from "./GoogleDriveFolderButton";
import { MusicasAtualizacoesSkeleton } from "./MusicasSkeletons";
import { VipUpgradeBanner } from "../VipUpgradeGate";
import { useMusicasSession } from "./MusicasSessionContext";
import { useMusicasToast } from "./MusicasToast";

type TreeResponse = {
  folders?: Array<VipMusicFolder | VipMusicCatalogItem>;
  rootFolderId?: string | null;
  canDownload?: boolean;
  error?: string;
};

function formatRelativeUpdate(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 0) return null;
  const mins = Math.max(1, Math.round(diffMs / 60_000));
  if (mins < 60) return `há ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `há ${hours} h`;
  const diffDays = Math.round(diffMs / 86_400_000);
  if (diffDays === 0) return "hoje";
  if (diffDays === 1) return "ontem";
  return `em ${date.toLocaleDateString("pt-BR")}`;
}

const AcervoCard = memo(function AcervoCard({
  folder,
  isNew,
  view,
  index,
  canOpenDrive,
  onPrefetchRoute,
}: {
  folder: VipMusicFolder | VipMusicCatalogItem;
  isNew: boolean;
  view: "grid" | "list";
  index: number;
  canOpenDrive: boolean;
  onPrefetchRoute: (href: string, slug: string) => void;
}) {
  const catalog = folder as VipMusicCatalogItem;
  const slug = slugifyFolderName(folder.name);
  const href = folderHref([slug]);
  const title = displayFolderName(folder.name);
  const cover = catalog.coverUrl?.trim() || null;
  const folderCount = catalog.folderCount;
  const trackCount = catalog.trackCount;
  const hasFolderStats = typeof folderCount === "number" && folderCount > 0;
  const hasTrackStats = typeof trackCount === "number" && trackCount > 0;
  const { label: statusLabel } = parseMonthStatus(folder.name);
  const badge = isNew ? "Novo" : statusLabel || null;

  const warm = () => onPrefetchRoute(href, slug);

  return (
    <div
      data-view={view}
      style={{ animationDelay: `${Math.min(index, 14) * 45}ms` }}
      className={`acervo-card-cv acervo-enter group/acervo relative min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111419] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-white/[0.16] hover:bg-[#161a21] ${
        view === "list" ? "flex items-center gap-2 pr-2.5" : "flex flex-col"
      }`}
    >
      <Link
        href={href}
        prefetch={false}
        onMouseEnter={warm}
        onPointerDown={warm}
        onFocus={warm}
        aria-label={`Abrir acervo ${title}`}
        className={`min-w-0 flex-1 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#01ff95] ${
          view === "list"
            ? "flex items-center gap-3.5 p-2 sm:gap-4 sm:p-2.5"
            : "flex flex-col"
        }`}
      >
        <div
          className={`relative shrink-0 overflow-hidden bg-[#0a0c10] ${
            view === "list" ? "h-16 w-16 rounded-xl sm:h-[72px] sm:w-[72px]" : "aspect-[16/11] w-full"
          }`}
        >
          {cover ? (
            <Image
              src={cover}
              alt=""
              fill
              sizes={view === "list" ? "72px" : "(max-width:480px) 50vw, (max-width:1024px) 33vw, 260px"}
              className="object-cover transition-transform duration-300 ease-out group-hover/acervo:scale-[1.04]"
              unoptimized={cover.startsWith("/api/")}
              priority={view === "grid" && index < 5}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(145deg,rgba(1,255,149,0.09),rgba(17,20,25,0.9)_55%,rgba(56,189,248,0.07))]">
              <Disc3 className="h-9 w-9 text-white/20 transition-transform duration-300 group-hover/acervo:rotate-12 group-hover/acervo:text-[#01ff95]/50 sm:h-11 sm:w-11" strokeWidth={1.2} aria-hidden />
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090b0e]/85 via-[#090b0e]/15 to-transparent" />
          {badge ? (
            <span
              className={`absolute left-2.5 top-2.5 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
                isNew
                  ? "bg-[#01ff95] text-[#05100a]"
                  : "border border-white/15 bg-[#090b0e]/80 text-white/85 backdrop-blur-md"
              }`}
            >
              {badge}
            </span>
          ) : null}
          {view === "grid" ? (
            <span
              className="absolute bottom-2.5 right-2.5 flex h-9 w-9 translate-y-1 items-center justify-center rounded-full bg-[#01ff95] text-[#05100a] opacity-0 shadow-[0_8px_20px_-6px_rgba(1,255,149,0.65)] transition-all duration-200 group-hover/acervo:translate-y-0 group-hover/acervo:opacity-100"
              aria-hidden
            >
              <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
            </span>
          ) : null}
        </div>

        <div className={`min-w-0 flex-1 ${view === "list" ? "text-left" : "flex flex-col px-3.5 pb-3.5 pt-3 text-left"}`}>
          <h3 className="line-clamp-2 text-[14px] font-bold leading-snug tracking-[-0.015em] text-white transition-colors duration-150 group-hover/acervo:text-[#01ff95]">
            {title}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-white/45">
            {hasFolderStats ? (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <FolderOpen className="h-3 w-3 text-white/40" />
                {folderCount!.toLocaleString("pt-BR")} pastas
              </span>
            ) : null}
            {hasTrackStats ? (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Music2 className="h-3 w-3 text-[#01ff95]/80" />
                {trackCount!.toLocaleString("pt-BR")} faixas
              </span>
            ) : null}
            {!hasFolderStats && !hasTrackStats ? (
              <span className="inline-flex items-center gap-1 text-white/60 transition-colors group-hover/acervo:text-[#01ff95]">
                Explorar <ArrowRight className="h-3 w-3" />
              </span>
            ) : null}
          </div>
        </div>
      </Link>

      {canOpenDrive ? (
        <div
          className={
            view === "list"
              ? "shrink-0"
              : "absolute right-2.5 top-2.5 z-10 opacity-90 transition-opacity duration-150 group-hover/acervo:opacity-100"
          }
        >
          <GoogleDriveFolderButton
            folderId={folder.id}
            canAccess={canOpenDrive}
            variant="icon"
            title={`Abrir ${title} no Google Drive`}
          />
        </div>
      ) : null}
    </div>
  );
});

export function AtualizacoesRootClient() {
  const router = useRouter();
  const { authenticated, hasVip, openLogin } = useMusicasSession();
  const { showToast } = useMusicasToast();
  const cachedTree = peekMusicasCache<TreeResponse>("/api/musicas/tree");
  const cachedHome = peekMusicasCache<VipMusicHomeSnapshot>("/api/musicas/home");
  const [folders, setFolders] = useState<Array<VipMusicFolder | VipMusicCatalogItem>>(
    cachedTree?.folders ?? [],
  );
  const [rootFolderId, setRootFolderId] = useState<string | null>(
    cachedTree?.rootFolderId ?? null,
  );
  const [home, setHome] = useState<VipMusicHomeSnapshot | null>(cachedHome ?? null);
  const [loading, setLoading] = useState(!cachedTree?.folders?.length);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(() => readLastAutoSync());
  const [catalogView, setCatalogView] = useState<"grid" | "list">("grid");

  const handlePrefetchRoute = useCallback(
    (href: string, slug: string) => {
      prefetchMusicasJson(`/api/musicas/resolve?slug=${encodeURIComponent(slug)}`);
      router.prefetch(href);
    },
    [router],
  );

  const handleDriveBlocked = useCallback(() => {
    if (!authenticated) {
      openLogin();
      return;
    }
    showToast("Plano VIP necessário para abrir a pasta no Google Drive.", "error");
  }, [authenticated, openLogin, showToast]);

  const loadTree = useCallback(async (forceRefresh = false) => {
    if (forceRefresh || !peekMusicasCache("/api/musicas/tree")) setLoading(true);
    setError(null);
    try {
      if (forceRefresh) clearMusicasCache("/api/musicas/");
      const data = await fetchMusicasJson<TreeResponse>(
        forceRefresh ? "/api/musicas/tree?refresh=1" : "/api/musicas/tree",
        { forceRefresh },
      );
      setFolders(data.folders ?? []);
      setRootFolderId(data.rootFolderId ?? null);
      if (data.error) setError(data.error);
    } catch {
      setError("Não foi possível carregar as pastas do Drive.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHome = useCallback(async (forceRefresh = false) => {
    try {
      const data = await fetchMusicasJson<VipMusicHomeSnapshot>(
        forceRefresh ? "/api/musicas/home?refresh=1" : "/api/musicas/home",
        { forceRefresh },
      );
      setHome(data);
      if (data.syncedAt && !readLastAutoSync()) {
        setUpdatedAt(data.syncedAt);
      }
    } catch {
      /* opcional */
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const result = await autoSyncDriveOnEnter();
      if (cancelled) return;
      if (result?.syncedAt) setUpdatedAt(result.syncedAt);
      await Promise.all([loadTree(false), loadHome(false)]);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadHome, loadTree]);

  const folderIds = useMemo(() => folders.map((folder) => folder.id), [folders]);
  const seenNewFolderIds = useNewFolderHighlights(monthsReadKey(), folderIds);
  const newFolderIds = useMemo(
    () => new Set([...seenNewFolderIds, ...folders.filter((folder) => folder.isNew).map((folder) => folder.id)]),
    [folders, seenNewFolderIds],
  );

  const trackCount = useMemo(() => {
    const fromTree = folders.reduce((sum, folder) => {
      const count = (folder as VipMusicCatalogItem).trackCount;
      return sum + (typeof count === "number" && count > 0 ? count : 0);
    }, 0);
    if (fromTree > 0) return fromTree;
    if (home?.stats.trackCount && home.stats.trackCount > 0) return home.stats.trackCount;
    return null;
  }, [folders, home]);

  const updatedLabel =
    updatedAt || home?.syncedAt
      ? formatRelativeUpdate(updatedAt ?? home?.syncedAt ?? "")
      : null;

  return (
    <div className="music-updates-page w-full">
      {/* Banner natalino com neve leve acima do cabeçalho principal */}
      <AtualizacoesNatalBanner
        rootFolderId={rootFolderId}
        hasVip={hasVip}
        onDriveBlocked={handleDriveBlocked}
      />

      {/* Cabeçalho estúdio moderno — acesso direto à pasta inteira no Google Drive */}
      <header className="card-glow relative mb-5 overflow-hidden rounded-2xl border border-white/[0.07] bg-[linear-gradient(145deg,#13171f_0%,#0e1116_65%,#0c0f13_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="hero-grid-bg absolute inset-0 opacity-70" />
          <div className="absolute -left-24 -top-32 h-64 w-64 rounded-full bg-[#01ff95]/[0.13] blur-3xl" />
          <div className="absolute -right-20 -top-24 h-56 w-56 rounded-full bg-[#38bdf8]/[0.10] blur-3xl" />
        </div>
        <div className="relative flex flex-col gap-4 px-4 py-5 sm:px-6 sm:py-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">
              <span className="text-[#01ff95]">BRS Pool · Google Drive</span>
              {updatedLabel ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 normal-case tracking-normal text-white/55">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#01ff95] opacity-60" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#01ff95]" />
                  </span>
                  Atualizado {updatedLabel}
                </span>
              ) : null}
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">
              Atualizações &amp; <span className="updates-title-gradient">Acervos</span>
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-white/55">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 tabular-nums">
                <FolderOpen className="h-3.5 w-3.5 text-white/40" />
                <strong className="font-semibold text-white/90">{folders.length}</strong>{" "}
                {folders.length === 1 ? "acervo" : "acervos"}
              </span>
              {typeof trackCount === "number" && trackCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 tabular-nums">
                  <Music2 className="h-3.5 w-3.5 text-[#01ff95]" />
                  <strong className="font-semibold text-white/90">
                    {trackCount.toLocaleString("pt-BR")}
                  </strong>{" "}
                  faixas
                </span>
              ) : null}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                  hasVip
                    ? "border-[#01ff95]/25 bg-[#01ff95]/[0.07] text-[#01ff95]"
                    : "border-white/[0.07] bg-white/[0.03] text-white/45"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${hasVip ? "bg-[#01ff95]" : "bg-white/30"}`} />
                {hasVip ? "VIP ativo" : "Visitante"}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <GoogleDriveFolderButton
              folderId={rootFolderId}
              canAccess={hasVip && Boolean(rootFolderId)}
              label="Abrir pasta inteira no Google Drive"
              variant="primary"
              onBlocked={handleDriveBlocked}
              className="h-11 w-full px-4 text-xs sm:h-10 sm:w-auto sm:text-[13px]"
            />
            <div className="flex items-center gap-2">
              <Link
                href="/musicas/artistas"
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3.5 text-xs font-semibold text-white/80 transition-colors duration-150 hover:border-white/20 hover:bg-white/[0.08] hover:text-white sm:flex-none"
              >
                <Headphones className="h-3.5 w-3.5 text-[#38bdf8]" /> Artistas
              </Link>
              <div
                className="flex h-10 shrink-0 items-center gap-0.5 rounded-lg border border-white/10 bg-[#090b0e] p-1"
                aria-label="Visualização do catálogo"
              >
                <button
                  type="button"
                  aria-label="Ver em grade"
                  aria-pressed={catalogView === "grid"}
                  onClick={() => setCatalogView("grid")}
                  className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                    catalogView === "grid" ? "bg-[#01ff95] text-[#05100a]" : "text-white/45 hover:text-white"
                  }`}
                >
                  <Grid2X2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Ver em lista"
                  aria-pressed={catalogView === "list"}
                  onClick={() => setCatalogView("list")}
                  className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                    catalogView === "list" ? "bg-[#01ff95] text-[#05100a]" : "text-white/45 hover:text-white"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {!hasVip && <VipUpgradeBanner />}

      {error && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadTree(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/15 hover:text-red-200"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Tentar de novo
          </button>
        </div>
      )}

      <section id="acervos" className="updates-acervo-section mb-8 scroll-mt-20">
        {loading && folders.length === 0 ? (
          <MusicasAtualizacoesSkeleton view={catalogView} />
        ) : (
          <div
            key={catalogView}
            className={
              catalogView === "list"
                ? "grid grid-cols-1 gap-2.5 md:grid-cols-2"
                : "grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5"
            }
          >
            {folders.map((folder, index) => (
              <AcervoCard
                key={folder.id}
                folder={folder}
                isNew={newFolderIds.has(folder.id)}
                view={catalogView}
                index={index}
                canOpenDrive={hasVip}
                onPrefetchRoute={handlePrefetchRoute}
              />
            ))}
          </div>
        )}
        {!loading && folders.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-white/[0.07] bg-[#111419] px-4 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#01ff95]/20 bg-[#01ff95]/[0.07]">
              <Disc3 className="h-7 w-7 text-[#01ff95]/70" strokeWidth={1.4} aria-hidden />
            </span>
            <p className="mt-4 text-sm font-semibold text-white/85">Nenhum acervo por aqui ainda</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-white/45">
              O catálogo pode estar sincronizando com o Google Drive. Tente atualizar em alguns instantes.
            </p>
            <button
              type="button"
              onClick={() => void loadTree(true)}
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#01ff95] px-4 py-2 text-xs font-bold text-[#05100a] transition hover:brightness-110"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Atualizar agora
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
