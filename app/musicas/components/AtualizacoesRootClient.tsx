"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Disc3, FolderOpen, Grid2X2, Headphones, List, Music2, Play, Radio, RefreshCw, Sparkles } from "lucide-react";
import type { VipMusicCatalogItem, VipMusicFolder } from "../../lib/vip-music-catalog";
import type { VipMusicHomeSnapshot } from "../../lib/vip-music-home";
import {
  displayFolderName,
  folderHref,
  parseMonthStatus,
  slugifyFolderName,
} from "../../lib/vip-music-slugs";
import { formatStyleNameForDisplay } from "../../lib/style-display";
import {
  clearMusicasCache,
  fetchMusicasJson,
  peekMusicasCache,
  prefetchMusicasJson,
} from "../lib/musicas-fetch-cache";
import {
  getContinueListening,
  getRecentFolders,
  type ContinueListening,
  type RecentFolder,
} from "../lib/music-library-storage";
import { monthsReadKey } from "../lib/read-state";
import { useNewFolderHighlights } from "../lib/use-new-folder-highlights";
import { autoSyncDriveOnEnter, readLastAutoSync } from "../lib/auto-drive-sync";
import { AtualizacoesSyncNotice } from "./AtualizacoesSyncNotice";
import { MusicasCenterLoading } from "./MusicasSkeletons";
import { MusicLibraryShelf, MusicLibraryTile } from "./MusicLibraryTiles";
import { VipUpgradeBanner } from "../VipUpgradeGate";
import { useMusicasSession } from "./MusicasSessionContext";

type TreeResponse = { folders?: Array<VipMusicFolder | VipMusicCatalogItem>; error?: string };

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

function AcervoCard({
  folder,
  isNew,
  view,
  onPrefetchRoute,
}: {
  folder: VipMusicFolder | VipMusicCatalogItem;
  isNew: boolean;
  view: "grid" | "list";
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
    <Link
      href={href}
      prefetch={false}
      onMouseEnter={warm}
      onPointerDown={warm}
      onFocus={warm}
      aria-label={`Abrir acervo ${title}`}
      className={`group/acervo min-w-0 overflow-hidden rounded-xl border border-white/[0.08] bg-[#16191e] outline-none transition-[border-color,background-color] duration-150 hover:border-[#01ff95]/45 hover:bg-[#1b2027] focus-visible:ring-2 focus-visible:ring-[#01ff95] ${
        view === "list"
          ? "flex items-center gap-3 p-2 sm:gap-4 sm:p-2.5"
          : "flex flex-col"
      }`}
    >
      <div
        className={`relative shrink-0 overflow-hidden bg-[#0d1014] ${
          view === "list" ? "h-16 w-16 rounded-lg sm:h-20 sm:w-20" : "aspect-[4/3] w-full"
        }`}
      >
        {cover ? (
          <Image
            src={cover}
            alt=""
            fill
            sizes={view === "list" ? "80px" : "(max-width:480px) 50vw, (max-width:1024px) 33vw, 240px"}
            className="object-cover transition-opacity duration-150 group-hover/acervo:opacity-90"
            unoptimized={cover.startsWith("/api/")}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,rgba(1,255,149,0.08),rgba(96,205,255,0.06)_60%,transparent)]">
            <Disc3 className="h-10 w-10 text-white/25 sm:h-12 sm:w-12" strokeWidth={1.1} aria-hidden />
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
        {badge ? (
          <span
            className={`absolute left-2 top-2 rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.08em] ${
              isNew
                ? "bg-[#01ff95] text-[#07120c]"
                : "border border-white/15 bg-black/75 text-[#60cdff]"
            }`}
          >
            {badge}
          </span>
        ) : null}
        <span
          className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#01ff95] text-[#07120c] opacity-0 transition-opacity duration-150 group-hover/acervo:opacity-100"
          aria-hidden
        >
          <Play className="ml-0.5 h-3.5 w-3.5" fill="currentColor" />
        </span>
      </div>

      <div className={`min-w-0 flex-1 ${view === "list" ? "pr-1 text-left" : "flex flex-col px-3 pb-3 pt-2.5 text-left"}`}>
        <h3 className="line-clamp-2 text-[13px] font-bold leading-snug text-white transition-colors duration-150 group-hover/acervo:text-[#01ff95] sm:text-[14px]">
          {title}
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-white/50">
          {hasFolderStats ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <FolderOpen className="h-3 w-3 text-[#60cdff]" />
              {folderCount!.toLocaleString("pt-BR")} pastas
            </span>
          ) : null}
          {hasTrackStats ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Music2 className="h-3 w-3 text-[#01ff95]" />
              {trackCount!.toLocaleString("pt-BR")} faixas
            </span>
          ) : null}
          {!hasFolderStats && !hasTrackStats ? (
            <span className="inline-flex items-center gap-1 text-[#60cdff]">
              Abrir <ArrowRight className="h-3 w-3" />
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

export function AtualizacoesRootClient() {
  const router = useRouter();
  const { hasVip } = useMusicasSession();
  const cachedTree = peekMusicasCache<TreeResponse>("/api/musicas/tree");
  const cachedHome = peekMusicasCache<VipMusicHomeSnapshot>("/api/musicas/home");
  const [folders, setFolders] = useState<Array<VipMusicFolder | VipMusicCatalogItem>>(
    cachedTree?.folders ?? [],
  );
  const [home, setHome] = useState<VipMusicHomeSnapshot | null>(cachedHome ?? null);
  const [loading, setLoading] = useState(!cachedTree?.folders?.length);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(() => readLastAutoSync());
  const [continueItem, setContinueItem] = useState<ContinueListening | null>(null);
  const [recent, setRecent] = useState<RecentFolder[]>([]);
  const [catalogView, setCatalogView] = useState<"grid" | "list">("grid");

  const handlePrefetchRoute = useCallback(
    (href: string, slug: string) => {
      prefetchMusicasJson(`/api/musicas/resolve?slug=${encodeURIComponent(slug)}`);
      router.prefetch(href);
    },
    [router],
  );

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
    setContinueItem(getContinueListening());
    setRecent(getRecentFolders());
    return () => {
      cancelled = true;
    };
  }, [loadHome, loadTree]);

  const folderIds = folders.map((folder) => folder.id);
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
      {/* Cabeçalho enxuto estilo Beatport — pastas visíveis imediatamente acima da dobra */}
      <header className="mb-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#16191e]">
        <div className="h-[2px] w-full bg-gradient-to-r from-[#01ff95] via-[#60cdff]/60 to-transparent" />
        <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#01ff95]">
                <Radio className="h-3 w-3" /> BRS Pool · Drive
              </span>
              {updatedLabel ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-white/45">
                  <RefreshCw className="h-3 w-3" /> {updatedLabel}
                </span>
              ) : null}
            </div>
            <h1 className="mt-1 font-display text-xl font-black tracking-tight text-white sm:text-2xl">
              Atualizações &amp; Acervos
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-semibold tabular-nums text-white/80">
              <FolderOpen className="h-3.5 w-3.5 text-[#60cdff]" />
              {folders.length} {folders.length === 1 ? "acervo" : "acervos"}
            </span>
            {typeof trackCount === "number" && trackCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-semibold tabular-nums text-white/80">
                <Music2 className="h-3.5 w-3.5 text-[#01ff95]" />
                {trackCount.toLocaleString("pt-BR")} faixas
              </span>
            ) : null}
            <span
              className={`inline-flex items-center rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                hasVip
                  ? "border-[#01ff95]/30 bg-[#01ff95]/10 text-[#01ff95]"
                  : "border-white/10 bg-white/[0.04] text-white/50"
              }`}
            >
              {hasVip ? "VIP ativo" : "Visitante"}
            </span>
            <Link
              href="/musicas/artistas"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 text-xs font-semibold text-white/85 transition hover:border-[#60cdff]/40 hover:text-white"
            >
              <Headphones className="h-3.5 w-3.5 text-[#60cdff]" /> Artistas
            </Link>
            <div
              className="flex shrink-0 items-center gap-0.5 rounded-lg border border-white/10 bg-[#0d1014] p-0.5"
              aria-label="Visualização do catálogo"
            >
              <button
                type="button"
                aria-label="Ver em grade"
                aria-pressed={catalogView === "grid"}
                onClick={() => setCatalogView("grid")}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
                  catalogView === "grid" ? "bg-[#01ff95] text-[#07120c]" : "text-white/50 hover:text-white"
                }`}
              >
                <Grid2X2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Ver em lista"
                aria-pressed={catalogView === "list"}
                onClick={() => setCatalogView("list")}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
                  catalogView === "list" ? "bg-[#01ff95] text-[#07120c]" : "text-white/50 hover:text-white"
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <AtualizacoesSyncNotice />

      {!hasVip && <VipUpgradeBanner />}

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <section id="acervos" className="updates-acervo-section mb-8 scroll-mt-20">
        {loading && folders.length === 0 ? (
          <MusicasCenterLoading label="Carregando acervos…" />
        ) : (
          <div
            className={
              catalogView === "list"
                ? "grid grid-cols-1 gap-2.5 md:grid-cols-2"
                : "grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
            }
          >
            {folders.map((folder) => (
              <AcervoCard
                key={folder.id}
                folder={folder}
                isNew={newFolderIds.has(folder.id)}
                view={catalogView}
                onPrefetchRoute={handlePrefetchRoute}
              />
            ))}
          </div>
        )}
        {!loading && folders.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-[#16191e] px-4 py-10 text-center text-sm text-white/50">
            Nenhum acervo disponível no momento.
          </p>
        ) : null}
      </section>

      {continueItem ? (
        <MusicLibraryShelf title="Continuar ouvindo">
          <Link
            href={continueItem.href}
            prefetch={false}
            className="group flex w-[min(100%,300px)] flex-shrink-0 items-center gap-3 rounded-xl border border-white/[0.08] bg-[#16191e] p-2.5 transition hover:border-[#01ff95]/40 hover:bg-[#1b2027]"
          >
            <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-[#01ff95]/15 text-[#01ff95]">
              <Disc3 className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-bold text-white">
                {continueItem.title}
              </span>
              <span className="mt-0.5 block truncate text-[11px] text-white/50">
                {continueItem.artist || formatStyleNameForDisplay(continueItem.styleName)}
              </span>
            </span>
          </Link>
        </MusicLibraryShelf>
      ) : null}

      {recent.length > 0 ? (
        <MusicLibraryShelf title="Visitadas recentemente">
          {recent.map((folder, index) => (
            <MusicLibraryTile
              key={folder.href}
              href={folder.href}
              title={folder.name}
              index={index + 3}
              size="shelf"
              icon={Sparkles}
            />
          ))}
        </MusicLibraryShelf>
      ) : null}
    </div>
  );
}
