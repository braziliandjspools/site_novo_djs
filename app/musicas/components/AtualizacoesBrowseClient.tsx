"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowLeft, ChevronRight, Download, Home, Loader2, MonitorDown, Pause, Play, RefreshCw } from "lucide-react";
import type { PreviewTrack } from "../../lib/google-drive";
import type { VipMusicCatalogItem, VipMusicFolder } from "../../lib/vip-music-catalog";
import { VIP_MUSIC_TRACKS_PAGE_SIZE } from "../../lib/vip-music-catalog";
import {
  childrenAreWeekFolders,
  displayFolderName,
  folderHref,
  isMonthFolderName,
  slugifyFolderName,
  slugifyStyleName,
} from "../../lib/vip-music-slugs";
import { matchStyleSlug } from "../atualizacoes/AtualizacoesSearch";
import {
  clearMusicasCache,
  fetchMusicasJson,
  peekMusicasCache,
  prefetchMusicasJson,
  setMusicasCache,
} from "../lib/musicas-fetch-cache";
import { startBrowserTrackDownload } from "../lib/browser-download-file";
import { sendPackSlugToDownloader } from "../lib/send-to-downloader";
import { isDownloaderSendCancelled } from "./DownloaderBulkConfirm";
import { autoSyncDriveOnEnter } from "../lib/auto-drive-sync";
import { resolveAtualizacoesMonthBanner } from "../lib/atualizacoes-month-banners";
import { AtualizacoesFolderBanner } from "./AtualizacoesFolderBanner";
import { AtualizacoesMonthFooterNav } from "./AtualizacoesMonthFooterNav";
import { AtualizacoesDriveSyncButton } from "./AtualizacoesDriveSyncButton";
import { AtualizacoesMonthHero } from "./AtualizacoesMonthHero";
import { GoogleDriveFolderButton } from "./GoogleDriveFolderButton";
import { StyleFolderLinks } from "./StyleFolderLinks";
import { BrowserPackDownloadConfirm } from "./BrowserPackDownloadConfirm";
import { CopyPackLinkButton } from "./CopyPackLinkButton";
import { MusicLibraryBrowseShell } from "./MusicLibraryBrowseShell";
import { VipMusicTrackList } from "./VipMusicTrackList";
import { VipUpgradeBanner } from "../VipUpgradeGate";
import { useDownloaderSync } from "./DownloaderSyncContext";
import { useMusicasSession } from "./MusicasSessionContext";
import { useMusicasToast } from "./MusicasToast";
import { useVipMusicPlayerControls, type DriveBreadcrumbItem } from "./VipMusicPlayerContext";
import { pushRecentFolder } from "../lib/music-library-storage";
import { stylesReadKey, weeksReadKey } from "../lib/read-state";
import { useNewFolderHighlights } from "../lib/use-new-folder-highlights";
import {
  flattenTrackSections,
  groupTracksByUploadDate,
} from "../lib/track-date-groups";
import { MusicasCenterLoading, MusicasTracksSkeleton } from "./MusicasSkeletons";

type ResolveResponse = {
  folderId: string;
  folderName: string;
  level: "folders" | "tracks";
  items: VipMusicCatalogItem[];
  tracks?: PreviewTrack[];
  tracksHasMore?: boolean;
  page?: number;
  pageSize?: number;
  updateDays?: { slug: string; label: string }[];
  filterPools?: { slug: string; name: string }[];
  filterStyles?: { slug: string; name: string }[];
  coverUrl?: string | null;
  canPlay: boolean;
  canDownload?: boolean;
  canPlayFull?: boolean;
  resolvedPath: { slug: string; id: string; name: string }[];
  slugSegments: string[];
  /** Irmãos da pasta atual (mesmo nível) — vem do resolve. */
  siblings?: VipMusicFolder[];
};

type AtualizacoesBrowseClientProps = {
  slugSegments: string[];
};

function resolveUrl(
  slugPath: string,
  forceRefresh = false,
  page = 1,
  day?: string,
  pool?: string,
  style?: string,
) {
  const params = new URLSearchParams({ slug: slugPath });
  if (forceRefresh) params.set("refresh", "1");
  if (page > 1) params.set("page", String(page));
  if (day) params.set("dia", day);
  if (pool) params.set("pool", pool);
  if (style) params.set("estilo", style);
  return `/api/musicas/resolve?${params.toString()}`;
}

async function triggerTrackDownload(track: PreviewTrack) {
  startBrowserTrackDownload(track);
}

export function AtualizacoesBrowseClient({ slugSegments }: AtualizacoesBrowseClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toggleTrack, pause, playingFolderId, playingId, isPlaying } = useVipMusicPlayerControls();
  const { authenticated, hasVip, openLogin } = useMusicasSession();
  const sync = useDownloaderSync();
  const { showToast } = useMusicasToast();
  const estiloSlug = searchParams.get("estilo");
  const dayFilter = searchParams.get("dia") ?? "";
  const poolFilter = searchParams.get("pool") ?? "";
  const styleFilter = searchParams.get("estilo") ?? "";
  const currentPage = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const faixaId = searchParams.get("faixa");
  const slugPath = slugSegments.join("/");
  const packSlug = slugSegments[0] ?? "";
  /** Compat: 1º segmento (pack ou mês legado). */
  const monthSlug = slugSegments[0] ?? "";
  const weekSlug = slugSegments[1];
  const nestedWeekSlug = slugSegments[2];

  const initialCache = peekMusicasCache<ResolveResponse>(
    resolveUrl(slugPath, false, currentPage, dayFilter, poolFilter, styleFilter),
  );
  const [data, setData] = useState<ResolveResponse | null>(initialCache);
  const [filterMeta, setFilterMeta] = useState<{
    scope: string;
    filterPools: NonNullable<ResolveResponse["filterPools"]>;
    filterStyles: NonNullable<ResolveResponse["filterStyles"]>;
  } | null>(null);
  const [loading, setLoading] = useState(!initialCache);
  const [pageLoading, setPageLoading] = useState(false);
  const browseKey = `${slugPath}|${currentPage}|${dayFilter}|${poolFilter}|${styleFilter}`;
  const [settledBrowseKey, setSettledBrowseKey] = useState<string | null>(initialCache ? browseKey : null);
  const [refreshPending, setRefreshPending] = useState(true);
  const catalogLoading = refreshPending || settledBrowseKey !== browseKey;
  const [error, setError] = useState<string | null>(null);
  const [months, setMonths] = useState<VipMusicFolder[]>([]);
  const [packMonths, setPackMonths] = useState<VipMusicFolder[]>([]);
  const [siblingWeeks, setSiblingWeeks] = useState<VipMusicFolder[]>([]);
  const [siblingFolders, setSiblingFolders] = useState<VipMusicFolder[]>([]);
  const [playBusy, setPlayBusy] = useState(false);
  const [sendingPack, setSendingPack] = useState(false);
  const [downloadingPack, setDownloadingPack] = useState(false);
  const loadingMoreTracksRef = useRef(false);
  const browseRequestRef = useRef(0);
  const hasTracksRef = useRef(false);
  const [browserConfirmOpen, setBrowserConfirmOpen] = useState(false);
  const [bulkLimitNotice, setBulkLimitNotice] = useState<"downloader" | "download" | null>(null);
  // Paginação é contínua e independente do ano/repertório. Só encerra quando
  // a API não devolver novas faixas (ou devolver apenas IDs já carregados).
  const [tracksPaginationExhausted, setTracksPaginationExhausted] = useState(false);
  const [knownLastPage, setKnownLastPage] = useState(1);
  const [, startTransition] = useTransition();
  const paginationScope = `${slugPath}|${dayFilter}|${poolFilter}|${styleFilter}`;

  useEffect(() => {
    void fetchMusicasJson<{ folders?: VipMusicFolder[] }>("/api/musicas/tree")
      .then((body) => setMonths(body.folders ?? []))
      .catch(() => setMonths([]));
  }, []);

  useEffect(() => {
    hasTracksRef.current = false;
    setKnownLastPage(1);
  }, [paginationScope]);

  useEffect(() => {
    if (!packSlug) {
      setPackMonths([]);
      return;
    }
    let cancelled = false;
    void fetchMusicasJson<ResolveResponse>(resolveUrl(packSlug))
      .then((body) => {
        if (cancelled) return;
        if (body.level === "folders") {
          setPackMonths(body.items.filter((item) => isMonthFolderName(item.name)));
        } else {
          setPackMonths([]);
        }
      })
      .catch(() => {
        if (!cancelled) setPackMonths([]);
      });
    return () => {
      cancelled = true;
    };
  }, [packSlug]);

  useEffect(() => {
    const monthPath =
      slugSegments.length >= 2 ? slugSegments.slice(0, 2).join("/") : slugSegments[0] ?? "";
    if (!monthPath) {
      setSiblingWeeks([]);
      return;
    }
    // Já estamos no mês vendo semanas.
    if (data?.level === "folders" && childrenAreWeekFolders(data.items)) {
      setSiblingWeeks(data.items);
      return;
    }
    // Irmãos da semana atual.
    if (data?.siblings?.length && childrenAreWeekFolders(data.siblings)) {
      setSiblingWeeks(data.siblings);
      return;
    }
    let cancelled = false;
    void fetchMusicasJson<ResolveResponse>(resolveUrl(monthPath))
      .then((body) => {
        if (cancelled) return;
        if (body.level === "folders" && childrenAreWeekFolders(body.items)) {
          setSiblingWeeks(body.items);
        } else {
          setSiblingWeeks([]);
        }
      })
      .catch(() => {
        if (!cancelled) setSiblingWeeks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [slugSegments, data]);

  /** Irmãos da pasta atual (para prev/next no rodapé ao abrir faixas ou subpastas). */
  useEffect(() => {
    if (slugSegments.length < 2) {
      setSiblingFolders([]);
      return;
    }
    if (data?.siblings?.length) {
      setSiblingFolders(data.siblings);
      return;
    }
    const parentPath = slugSegments.slice(0, -1).join("/");
    let cancelled = false;
    void fetchMusicasJson<ResolveResponse>(resolveUrl(parentPath))
      .then((body) => {
        if (cancelled) return;
        if (body.level === "folders" && body.items.length > 0) {
          setSiblingFolders(body.items);
        } else {
          setSiblingFolders([]);
        }
      })
      .catch(() => {
        if (!cancelled) setSiblingFolders([]);
      });
    return () => {
      cancelled = true;
    };
  }, [slugPath, slugSegments, data]);

  const loadBrowse = useCallback(
    async (options?: { forceRefresh?: boolean }) => {
      const keyAtStart = `${slugPath}|${currentPage}|${dayFilter}|${poolFilter}|${styleFilter}`;
      const requestId = ++browseRequestRef.current;
      const canonicalUrl = resolveUrl(
        slugPath,
        false,
        currentPage,
        dayFilter,
        poolFilter,
        styleFilter,
      );
      const url = resolveUrl(
        slugPath,
        options?.forceRefresh,
        currentPage,
        dayFilter,
        poolFilter,
        styleFilter,
      );
      const cached = options?.forceRefresh ? null : peekMusicasCache<ResolveResponse>(canonicalUrl);
      const keepVisible = Boolean(options?.forceRefresh && hasTracksRef.current);
      const keepTable = hasTracksRef.current && !options?.forceRefresh;
      if (cached) {
        hasTracksRef.current = true;
        startTransition(() => setData(cached));
        setLoading(false);
        setPageLoading(false);
      } else if (keepTable) {
        setPageLoading(true);
      } else if (!keepVisible) {
        setLoading(true);
      }
      setError(null);

      try {
        if (options?.forceRefresh) clearMusicasCache("/api/musicas/");
        const body = await fetchMusicasJson<ResolveResponse>(url, {
          forceRefresh: options?.forceRefresh,
        });
        setMusicasCache(canonicalUrl, body);
        hasTracksRef.current = true;
        setData(body);
        setTracksPaginationExhausted(body.level === "tracks" ? !body.tracksHasMore : true);
        return body;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Pasta não encontrada.";
        setError(message);
        showToast(message, "error");
        if (!cached) setData(null);
        return null;
      } finally {
        if (requestId === browseRequestRef.current) {
          setSettledBrowseKey(keyAtStart);
          setRefreshPending(false);
          setLoading(false);
          setPageLoading(false);
          loadingMoreTracksRef.current = false;
        }
      }
    },
    [currentPage, slugPath, dayFilter, poolFilter, styleFilter, showToast],
  );

  useEffect(() => {
    void loadBrowse();
  }, [loadBrowse]);

  // Soft sync em background — não força reload da tabela (isso apagava o cache e deixava lento).
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await autoSyncDriveOnEnter();
      if (cancelled) return;
    })();
    return () => {
      cancelled = true;
    };
  }, [slugPath]);

  // O player (deck) vive no layout: navegar entre pastas não interrompe a música.

  const showingWeeks = useMemo(() => {
    if (!data || data.level !== "folders") return false;
    return childrenAreWeekFolders(data.items);
  }, [data]);

  const showingMonths = useMemo(() => {
    if (!data || data.level !== "folders" || showingWeeks) return false;
    return data.items.some((item) => isMonthFolderName(item.name)) &&
      data.items.filter((item) => isMonthFolderName(item.name)).length >=
        Math.max(1, Math.ceil(data.items.length * 0.4));
  }, [data, showingWeeks]);

  const showingStyles = Boolean(data && data.level === "folders" && !showingWeeks);
  const showingTracks = Boolean(data && data.level === "tracks");
  const directTracks = data?.tracks ?? [];
  const tracksHasMore = Boolean(data?.tracksHasMore);
  const trackPageSize = data?.pageSize ?? VIP_MUSIC_TRACKS_PAGE_SIZE;
  const trackPageCount = tracksHasMore
    ? Math.max(knownLastPage, currentPage + 1)
    : Math.max(1, currentPage);
  // Enquanto houver faixas e ainda não confirmarmos o fim, existe próxima página.
  const canLoadMoreTracks =
    showingTracks && directTracks.length > 0 && !tracksPaginationExhausted;

  useEffect(() => {
    if (!showingTracks || catalogLoading) return;
    if (!tracksHasMore || directTracks.length < trackPageSize) {
      setKnownLastPage(currentPage);
      return;
    }
    setKnownLastPage((current) => Math.max(current, currentPage + 1));
  }, [catalogLoading, currentPage, directTracks.length, showingTracks, trackPageSize, tracksHasMore]);

  // Links antigos ?estilo= passam a abrir a pasta na URL.
  useEffect(() => {
    if (!data || !estiloSlug || !showingStyles) return;
    const match = data.items.find((item) => matchStyleSlug(item.name, estiloSlug));
    if (!match) return;
    const nextSegments = [...slugSegments, slugifyStyleName(match.name)];
    const params = new URLSearchParams();
    if (faixaId) params.set("faixa", faixaId);
    const qs = params.toString();
    router.replace(qs ? `${folderHref(nextSegments)}?${qs}` : folderHref(nextSegments));
  }, [data, estiloSlug, faixaId, showingStyles, slugSegments, router]);

  useEffect(() => {
    if (!data) return;
    pushRecentFolder({
      name: displayFolderName(data.folderName),
      href: folderHref(slugSegments),
    });
  }, [data, slugSegments]);

  const filtersFolderId = data?.level === "tracks" ? data.folderId : "";
  const filterMetaScope = `${filtersFolderId}|${dayFilter}|${poolFilter}`;
  useEffect(() => {
    if (!filtersFolderId) return;
    let cancelled = false;
    void (async () => {
      try {
        const body = await fetchMusicasJson<{
          filterPools?: { slug: string; name: string }[];
          filterStyles?: { slug: string; name: string }[];
        }>(
          `${resolveUrl(slugPath, false, 1, dayFilter, poolFilter)}&meta=filters`,
        );
        if (cancelled) return;
        setFilterMeta({
          scope: filterMetaScope,
          filterPools: body.filterPools ?? [],
          filterStyles: body.filterStyles ?? [],
        });
      } catch {
        if (cancelled) return;
        setFilterMeta({ scope: filterMetaScope, filterPools: [], filterStyles: [] });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filtersFolderId, filterMetaScope, slugPath, dayFilter, poolFilter]);

  const playbackEnabled = Boolean(data?.canPlay);
  const downloadEnabled = Boolean(data?.canDownload ?? data?.canPlayFull);
  const prepareNextTrackPage = useCallback(() => {
    if (!canLoadMoreTracks || loadingMoreTracksRef.current) return;
    const nextPage = currentPage + 1;
    const nextParams = new URLSearchParams();
    nextParams.set("slug", slugPath);
    if (nextPage > 1) nextParams.set("page", String(nextPage));
    if (dayFilter) nextParams.set("dia", dayFilter);
    if (poolFilter) nextParams.set("pool", poolFilter);
    if (styleFilter) nextParams.set("estilo", styleFilter);
    prefetchMusicasJson(`/api/musicas/resolve?${nextParams.toString()}`);
  }, [canLoadMoreTracks, currentPage, dayFilter, poolFilter, styleFilter, slugPath]);

  const goToTrackPage = useCallback((page: number) => {
    if (page < 1 || page === currentPage) return;
    // Os números exibidos na paginação são destinos diretos.
    // Não bloqueie um número só porque o total de páginas ainda não foi
    // descoberto pelo carregamento anterior: a API resolve a página solicitada.
    const params = new URLSearchParams(searchParams.toString());
    if (page > 1) params.set("page", String(page));
    else params.delete("page");
    params.delete("trackOffset");
    params.delete("trackLimit");
    const qs = params.toString();
    showToast(`Carregando página ${String(page).padStart(2, "0")}…`, "info", 2200);
    router.push(qs ? `${window.location.pathname}?${qs}` : window.location.pathname, { scroll: false });
  }, [currentPage, router, searchParams, showToast]);

  const loadMoreTracks = useCallback(async () => {
    if (
      !data ||
      data.level !== "tracks" ||
      loadingMoreTracksRef.current ||
      !canLoadMoreTracks
    ) return;

    loadingMoreTracksRef.current = true;
    setPageLoading(true);
    goToTrackPage(currentPage + 1);
  }, [canLoadMoreTracks, currentPage, data, goToTrackPage]);



  const monthTitle = data?.resolvedPath[0]
    ? displayFolderName(data.resolvedPath[0].name)
    : monthSlug.replace(/-/g, " ");
  const calendarMonthName =
    data?.resolvedPath.find((part) => isMonthFolderName(part.name))?.name ??
    (showingWeeks ? data?.folderName : undefined) ??
    monthTitle;
  const weekTitle = nestedWeekSlug
    ? displayFolderName(data?.resolvedPath[2]?.name ?? nestedWeekSlug.replace(/-/g, " "))
    : weekSlug
      ? displayFolderName(data?.resolvedPath[1]?.name ?? weekSlug.replace(/-/g, " "))
      : undefined;
  const currentTitle = data ? displayFolderName(data.folderName) : monthTitle;
  const parentFolderTitle = data?.resolvedPath.at(-2)
    ? displayFolderName(data.resolvedPath.at(-2)?.name ?? "")
    : null;

  const childIds = data?.items.map((item) => item.id) ?? [];
  const highlightKey = showingWeeks
    ? weeksReadKey(slugPath)
    : stylesReadKey(slugPath);
  const seenNewChildIds = useNewFolderHighlights(highlightKey, childIds);
  const newChildIds = useMemo(
    () => new Set([...seenNewChildIds, ...(data?.items.filter((item) => item.isNew).map((item) => item.id) ?? [])]),
    [data?.items, seenNewChildIds],
  );

  const relativeStyleBase = weekTitle ? `${monthTitle}/${weekTitle}` : monthTitle;
  const tracksRelativePath = data
    ? `${relativeStyleBase}/${displayFolderName(data.folderName)}`
    : relativeStyleBase;
  const showInitialSkeleton = loading && !data;

  const heroMode = showingTracks
    ? "tracks"
    : showingWeeks
      ? "weeks"
      : showingMonths
        ? "months"
        : "styles";
  const heroCount = showingTracks ? directTracks.length : (data?.items.length ?? 0);

  const packPlaying = Boolean(
    showingTracks && data && playingFolderId === data.folderId && playingId && isPlaying,
  );
  const monthBannerUrl = useMemo(
    () => resolveAtualizacoesMonthBanner(slugSegments),
    [slugSegments],
  );
  const normalizedSlugSegments = slugSegments.map((part) =>
    decodeURIComponent(part).trim().toLowerCase(),
  );
  const isOctober2026Folder =
    normalizedSlugSegments.at(-1) === "outubro-2026" &&
    normalizedSlugSegments.some((part) => part === "2026" || part === "atualizacoes-2026");
  const showFolderBanner = Boolean(
    showingTracks &&
      data &&
      !isOctober2026Folder &&
      (monthBannerUrl || isMonthFolderName(data.folderName)),
  );

  const handleDriveBlocked = useCallback(() => {
    if (!authenticated) {
      openLogin();
      return;
    }
    showToast("Plano VIP necessário para abrir a pasta no Google Drive.", "error");
  }, [authenticated, openLogin, showToast]);

  const handlePackPlay = useCallback(async () => {
    if (!data || !playbackEnabled || playBusy || directTracks.length === 0) return;
    if (packPlaying) {
      pause();
      return;
    }
    const sections = groupTracksByUploadDate(directTracks);
    const first = flattenTrackSections(sections)[0] ?? directTracks[0];
    if (!first) return;
    setPlayBusy(true);
    try {
      await toggleTrack(data.folderId, first.id);
    } catch {
      showToast("Não foi possível iniciar a reprodução.", "error");
    } finally {
      setPlayBusy(false);
    }
  }, [
    data,
    directTracks,
    packPlaying,
    pause,
    playBusy,
    playbackEnabled,
    showToast,
    toggleTrack,
  ]);

  const handlePackSendToDownloader = useCallback(async () => {
    if (sendingPack) return;
    if (!authenticated) {
      openLogin();
      return;
    }
    if (!hasVip || !downloadEnabled) {
      showToast("Plano VIP necessário para usar o Downloader.", "error");
      return;
    }
    setSendingPack(true);
    try {
      const result = await sendPackSlugToDownloader(slugPath, {
        target: sync?.selectedTarget,
        devices: sync?.devices,
        root: "vip",
      });
      showToast(
        result.count === 1
          ? "1 faixa adicionada ao BRS Downloader"
          : `${result.count} faixas adicionadas ao BRS Downloader (estrutura de pastas preservada)`,
      );
      await sync?.refresh();
    } catch (err) {
      if (isDownloaderSendCancelled(err)) return;
      showToast(err instanceof Error ? err.message : "Não foi possível enviar a pasta.", "error");
    } finally {
      setSendingPack(false);
    }
  }, [
    authenticated,
    downloadEnabled,
    hasVip,
    openLogin,
    sendingPack,
    showToast,
    slugPath,
    sync,
  ]);

  const runBrowserPackDownload = useCallback(async () => {
    if (downloadingPack || directTracks.length === 0) return;
    setDownloadingPack(true);
    let ok = 0;
    let failed = 0;
    try {
      showToast(
        directTracks.length === 1
          ? "Baixando 1 faixa no navegador…"
          : `Baixando ${directTracks.length} faixas no navegador…`,
      );
      for (const track of directTracks) {
        try {
          await triggerTrackDownload(track);
          ok += 1;
          await new Promise((resolve) => window.setTimeout(resolve, 250));
        } catch {
          failed += 1;
        }
      }
      if (failed === 0) {
        showToast(ok === 1 ? "Download concluído" : `${ok} downloads concluídos`);
      } else {
        showToast(`${ok} ok · ${failed} falharam`, "error");
      }
    } finally {
      setDownloadingPack(false);
    }
  }, [directTracks, downloadingPack, showToast]);

  const handlePackDownload = useCallback(async () => {
    if (downloadingPack || directTracks.length === 0) return;
    if (!authenticated) {
      openLogin();
      return;
    }
    if (!downloadEnabled) {
      showToast("Plano VIP necessário para baixar o pack.", "error");
      return;
    }
    if (directTracks.length > 50 || tracksHasMore) {
      setBulkLimitNotice("download");
      return;
    }
    setBrowserConfirmOpen(true);
  }, [
    authenticated,
    directTracks.length,
    downloadEnabled,
    downloadingPack,
    openLogin,
    showToast,
    tracksHasMore,
  ]);

  const parentSegments = slugSegments.slice(0, -1);
  const parentPathKey = parentSegments.join("/");
  const homeParentHref = parentPathKey
    ? folderHref(parentPathKey.split("/"))
    : "/musicas/atualizacoes";
  const currentFolderSlug = slugSegments.at(-1) ?? "";
  const breadcrumbNavRef = useRef<HTMLElement | null>(null);
  const breadcrumbPath = data?.resolvedPath.map((part) => part.id).join("/") ?? slugSegments.join("/");

  useEffect(() => {
    const nav = breadcrumbNavRef.current;
    if (nav) nav.scrollLeft = nav.scrollWidth;
  }, [breadcrumbPath]);
  const siblingNavItems = useMemo(
    () =>
      siblingFolders.map((folder) => {
        const slug = slugifyFolderName(folder.name);
        const parents = parentPathKey ? parentPathKey.split("/") : [];
        return {
          slug,
          label: displayFolderName(folder.name),
          href: folderHref([...parents, slug]),
        };
      }),
    [siblingFolders, parentPathKey],
  );
  /** Prev/next entre pastas irmãs (ex.: Funk ↔ House) + Home na pasta pai. */
  const useSiblingFolderNav =
    slugSegments.length >= 2 &&
    siblingNavItems.length > 1 &&
    (showingTracks || showingStyles) &&
    !(showingStyles && Boolean(weekSlug) && slugSegments.length === 2);

  const folderBreadcrumbs = useMemo<DriveBreadcrumbItem[]>(
    () =>
      (data?.resolvedPath ?? []).map((part, index, all) => ({
        label: displayFolderName(part.name),
        href: folderHref(all.slice(0, index + 1).map((item) => item.slug)),
      })),
    [data?.resolvedPath],
  );
  const currentFolderHref = folderHref(slugSegments);

  const warmFolder = useCallback(
    (segments: string[]) => {
      prefetchMusicasJson(resolveUrl(segments.join("/")));
      router.prefetch(folderHref(segments));
    },
    [router],
  );

  return (
    <div className={`music-updates-page w-full${isOctober2026Folder ? " updates-october-halloween-page" : ""}`}>
      <nav
        ref={breadcrumbNavRef}
        aria-label="Caminho das pastas"
        className="updates-breadcrumb mb-4 flex w-full max-w-full items-center gap-1 overflow-x-auto text-[12px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <Link
          href={homeParentHref}
          aria-label="Voltar"
          title="Voltar"
          onPointerDown={() => {
            if (parentSegments.length > 0) warmFolder(parentSegments);
          }}
          className="mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-white/10 bg-white/[0.03] text-white/70 transition-colors duration-150 hover:border-[#01ff95]/40 hover:text-[#01ff95]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        </Link>
        <Link
          href="/musicas/atualizacoes"
          title="Voltar aos acervos"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 font-semibold text-white/55 transition-colors duration-150 hover:bg-white/[0.04] hover:text-white"
        >
          <Home className="h-3.5 w-3.5 text-[#01ff95]" aria-hidden />
          Acervos
        </Link>
        {(data?.resolvedPath ?? []).map((part, index, all) => {
          const hrefParts = all.slice(0, index + 1).map((item) => item.slug);
          const isLast = index === all.length - 1;
          const label = displayFolderName(part.name);
          return (
            <span key={`${part.id}-${part.slug}`} className="inline-flex shrink-0 items-center gap-1">
              <ChevronRight className="h-3 w-3 shrink-0 text-white/25" aria-hidden />
              {isLast ? (
                <span
                  aria-current="page"
                  title={label}
                  className="inline-flex h-8 max-w-[min(60vw,18rem)] items-center truncate rounded-md bg-[#01ff95]/10 px-2 font-bold text-[#01ff95]"
                >
                  <span className="truncate">{label}</span>
                </span>
              ) : (
                <Link
                  href={folderHref(hrefParts)}
                  title={label}
                  onPointerDown={() => warmFolder(hrefParts)}
                  className="inline-flex h-8 max-w-[min(42vw,14rem)] items-center rounded-md px-2 font-semibold text-white/55 transition-colors duration-150 hover:bg-white/[0.04] hover:text-white"
                >
                  <span className="truncate">{label}</span>
                </Link>
              )}
            </span>
          );
        })}
        {!data && (
          <span className="inline-flex shrink-0 items-center gap-1">
            <ChevronRight className="h-3 w-3 text-white/25" aria-hidden />
            <span aria-current="page" className="inline-flex h-8 max-w-[min(60vw,18rem)] items-center truncate rounded-md bg-[#01ff95]/10 px-2 font-bold text-[#01ff95]">
              <span className="truncate">{currentTitle}</span>
            </span>
          </span>
        )}
      </nav>

      {isOctober2026Folder ? (
        <div className="updates-october-halloween-banner mb-5">
          <div className="updates-october-season-label" aria-label="Atualizações de outubro de 2026">
            <span>Atualizações <span aria-hidden="true">·</span> Outubro 2026</span>
          </div>
          <AtualizacoesFolderBanner
            title="Outubro 2026"
            trackCount={100}
            hasMore
            belowImageUrl={monthBannerUrl}
            className="updates-october-halloween-card"
          />
        </div>
      ) : null}

      {showInitialSkeleton && (
        <MusicasTracksSkeleton rows={8} />
      )}



      {data && !showingTracks ? (
        <AtualizacoesMonthHero
          folderName={data.folderName}
          itemCount={heroCount}
          hasVip={hasVip}
          mode={heroMode}
          coverUrl={data.coverUrl}
          actions={
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <GoogleDriveFolderButton
                folderId={data.folderId}
                canAccess={downloadEnabled}
                label="Abrir pasta inteira no Google Drive"
                variant="primary"
                onBlocked={handleDriveBlocked}
                className="h-11 flex-1 px-4 text-xs sm:h-10 sm:flex-none sm:text-[13px]"
              />
              <CopyPackLinkButton
                slugSegments={slugSegments}
                label={`Copiar link de ${currentTitle}`}
                className="!h-11 !w-11 shrink-0 !rounded-lg sm:!h-10 sm:!w-10"
              />
            </div>
          }
        />
      ) : null}

      {!hasVip && data && <VipUpgradeBanner />}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadBrowse({ forceRefresh: true })}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/15 hover:text-red-200"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Tentar de novo
          </button>
        </div>
      )}

      {loading && data && !pageLoading ? (
        <p className="text-eyebrow mb-3 text-zinc-500">
          Atualizando…
        </p>
      ) : null}

      {pageLoading ? (
        <div
          className="mb-3 flex items-center gap-2 text-[12px] font-semibold text-[#01ff95]"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          Carregando página {currentPage}…
        </div>
      ) : null}

      {!error && data && showingWeeks && (
        <MusicLibraryBrowseShell
          slugSegments={slugSegments}
          resolvedPath={data.resolvedPath}
          rootPacks={months}
          currentChildren={data.items}
          siblings={siblingFolders}
          packMonths={packMonths.length > 0 ? packMonths : data.items}
          monthWeeks={data.items}
          newChildIds={newChildIds}
        >
          <StyleFolderLinks
            folders={data.items}
            slugSegments={slugSegments}
            newFolderIds={newChildIds}
            canOpenDrive={downloadEnabled}
          />
          <AtualizacoesMonthFooterNav
            monthSlug={monthSlug}
            months={months}
            weeks={data.items}
            weekSlug={weekSlug}
            homeHref="/musicas/atualizacoes"
            homeLabel="Home"
          />
        </MusicLibraryBrowseShell>
      )}

      {!error && data && showingStyles && (
        <MusicLibraryBrowseShell
          slugSegments={slugSegments}
          resolvedPath={data.resolvedPath}
          rootPacks={months}
          currentChildren={data.items}
          siblings={siblingFolders}
          packMonths={
            packMonths.length > 0
              ? packMonths
              : showingMonths
                ? data.items
                : packMonths
          }
          monthWeeks={siblingWeeks}
          newChildIds={newChildIds}
        >
          {data.items.length > 0 ? (
            <StyleFolderLinks
              folders={data.items}
              slugSegments={slugSegments}
              newFolderIds={newChildIds}
              canOpenDrive={downloadEnabled}
            />
          ) : null}
          {directTracks.length > 0 && (
            <div className="mt-4 space-y-4">
              <VipMusicTrackList
                folderId={data.folderId}
                groupByDate={false}
                tracks={directTracks}
                canPlay={playbackEnabled}
                canDownload={downloadEnabled}
                relativePath={relativeStyleBase}
                coverUrl={data.coverUrl}
                albumTitle={displayFolderName(data.folderName)}
                folderHref={currentFolderHref}
                folderBreadcrumbs={folderBreadcrumbs}
                layout="table"
                filterPools={filterMeta?.scope === filterMetaScope ? filterMeta.filterPools : undefined}
                filterStyles={filterMeta?.scope === filterMetaScope ? filterMeta.filterStyles : undefined}
                updateDays={data.updateDays}
                catalogLoading={catalogLoading}
                page={currentPage}
                pageCount={trackPageCount}
                pageLoading={pageLoading}
                onPageChange={goToTrackPage}
                hasMore={canLoadMoreTracks}
                onLoadMore={loadMoreTracks}
                onPrepareLoadMore={prepareNextTrackPage}
                continueContext={
                  monthSlug
                    ? {
                        monthSlug,
                        monthName: monthTitle,
                        weekSlug: nestedWeekSlug ?? weekSlug,
                        styleName: displayFolderName(data.folderName),
                      }
                    : undefined
                }
              />
            </div>
          )}
          {useSiblingFolderNav ? (
            <AtualizacoesMonthFooterNav
              monthSlug={monthSlug}
              months={months}
              siblings={siblingNavItems}
              currentSiblingSlug={currentFolderSlug}
              homeHref={homeParentHref}
              homeLabel="Home"
            />
          ) : (
            <AtualizacoesMonthFooterNav
              monthSlug={monthSlug}
              months={months}
              weeks={siblingWeeks}
              weekSlug={nestedWeekSlug ?? weekSlug}
              homeHref={
                slugSegments.length > 1
                  ? folderHref(slugSegments.slice(0, -1))
                  : "/musicas/atualizacoes"
              }
              homeLabel="Home"
            />
          )}
        </MusicLibraryBrowseShell>
      )}

      {!error && data && showingTracks && (
        <MusicLibraryBrowseShell
          hideSidebar
          slugSegments={slugSegments}
          resolvedPath={data.resolvedPath}
          rootPacks={months}
          currentChildren={[]}
          siblings={siblingFolders}
          packMonths={packMonths}
          monthWeeks={siblingWeeks}
          updateDays={data.updateDays}
          poolOptions={data.filterPools}
          catalogTracks={directTracks}
          newChildIds={newChildIds}
        >
          <div className="min-w-0 space-y-4">
            {showFolderBanner ? (
              <AtualizacoesFolderBanner
                title={currentTitle}
                trackCount={directTracks.length}
                hasMore={tracksHasMore}
                imageUrl={isOctober2026Folder ? null : monthBannerUrl}
                belowImageUrl={isOctober2026Folder ? monthBannerUrl : null}
              />
            ) : null}
            <section
              aria-label="Ações da pasta"
              className="card-glow relative flex flex-col gap-3.5 overflow-hidden rounded-2xl border border-white/[0.07] bg-[linear-gradient(145deg,#13171f_0%,#0e1116_65%,#0c0f13_100%)] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
              <div className="pointer-events-none absolute inset-0" aria-hidden>
                <div className="hero-grid-bg absolute inset-0 opacity-60" />
                <div className="absolute -left-20 -top-28 h-52 w-52 rounded-full bg-[#01ff95]/[0.12] blur-3xl" />
                <div className="absolute -right-16 -top-20 h-44 w-44 rounded-full bg-[#38bdf8]/[0.09] blur-3xl" />
              </div>
              <div className="relative flex min-w-0 items-center gap-3.5">
                {directTracks.length > 0 && playbackEnabled ? (
                  <button
                    type="button"
                    onClick={() => void handlePackPlay()}
                    disabled={playBusy}
                    aria-label={packPlaying ? "Pausar pasta" : "Tocar pasta"}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#01ff95] text-[#05100a] shadow-[0_8px_20px_-6px_rgba(1,255,149,0.55)] transition-transform duration-150 hover:scale-105 active:scale-95 disabled:cursor-wait disabled:opacity-60"
                  >
                    {playBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : packPlaying ? (
                      <Pause className="h-4 w-4" fill="currentColor" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
                    )}
                  </button>
                ) : null}
                <div className="min-w-0">
                  <h1 className="truncate font-display text-lg font-extrabold tracking-[-0.025em] text-white sm:text-xl" title={currentTitle}>
                    {currentTitle}
                  </h1>
                  <p className="mt-0.5 text-xs tabular-nums text-white/50">
                    {directTracks.length} {directTracks.length === 1 ? "faixa" : "faixas"}
                    {trackPageCount > 1
                      ? ` · pág. ${String(currentPage).padStart(2, "0")}/${String(trackPageCount).padStart(2, "0")}${tracksHasMore ? "+" : ""}`
                      : ""}
                  </p>
                </div>
              </div>
              <div className="relative flex flex-wrap items-center gap-2">
                <GoogleDriveFolderButton
                  folderId={data.folderId}
                  canAccess={downloadEnabled}
                  label="Abrir pasta no Google Drive"
                  variant="primary"
                  onBlocked={handleDriveBlocked}
                  className="h-11 w-full sm:h-9 sm:w-auto"
                />
                {directTracks.length > 0 && downloadEnabled ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void handlePackSendToDownloader()}
                      disabled={sendingPack}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-white/80 transition-colors duration-150 hover:border-white/20 hover:bg-white/[0.08] hover:text-white active:scale-[0.98] disabled:cursor-wait disabled:opacity-50 sm:h-9 sm:flex-none"
                    >
                      {sendingPack ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MonitorDown className="h-3.5 w-3.5 text-[#38bdf8]" />}
                      Downloader
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePackDownload()}
                      disabled={directTracks.length > 50 || tracksHasMore || downloadingPack}
                      title={directTracks.length > 50 || tracksHasMore ? "Pastas com mais de 50 faixas: abra no Google Drive ou use o Downloader" : "Baixar faixas pelo navegador"}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-white/75 transition-colors duration-150 hover:border-white/20 hover:bg-white/[0.08] hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:flex-none"
                    >
                      {downloadingPack ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                      Baixar
                    </button>
                  </>
                ) : null}
                <AtualizacoesDriveSyncButton
                  compact
                  label="Sincronizar"
                  className="!h-10 !min-h-10 !rounded-lg !border !border-white/10 !bg-white/[0.04] !px-3 !text-xs !font-semibold !text-white/75 hover:!border-[#01ff95]/40 hover:!text-[#01ff95] sm:!h-9 sm:!min-h-9"
                  onSynced={async () => {
                    setRefreshPending(true);
                    await loadBrowse({ forceRefresh: true });
                  }}
                />
                <CopyPackLinkButton
                  slugSegments={slugSegments}
                  filters={{ dia: dayFilter, pool: poolFilter, estilo: styleFilter }}
                  label="Copiar link para o BRS Downloader"
                  className="!h-10 !w-10 !rounded-lg sm:!h-9 sm:!w-9"
                />
              </div>
            </section>
            <div className="space-y-3">
                <VipMusicTrackList
                  folderId={data.folderId}
                  groupByDate={true}
                  embedded
                tracks={directTracks}
                canPlay={playbackEnabled}
                canDownload={downloadEnabled}
                relativePath={tracksRelativePath}
                coverUrl={data.coverUrl}
                albumTitle={displayFolderName(data.folderName)}
                folderHref={currentFolderHref}
                folderBreadcrumbs={folderBreadcrumbs}
                highlightTrackId={faixaId ?? undefined}
                autoPlayTrackId={playbackEnabled && faixaId ? faixaId : undefined}
                layout="table"
                filterPools={filterMeta?.scope === filterMetaScope ? filterMeta.filterPools : undefined}
                filterStyles={filterMeta?.scope === filterMetaScope ? filterMeta.filterStyles : undefined}
                updateDays={data.updateDays}
                catalogLoading={catalogLoading}
                page={currentPage}
                pageCount={trackPageCount}
                pageLoading={pageLoading}
                onPageChange={goToTrackPage}
                hasMore={canLoadMoreTracks}
                onLoadMore={loadMoreTracks}
                onPrepareLoadMore={prepareNextTrackPage}
                continueContext={
                  monthSlug
                    ? {
                        monthSlug,
                        monthName: monthTitle,
                        weekSlug,
                        styleName: displayFolderName(data.folderName),
                      }
                    : undefined
                  }
                />

            </div>
            {(useSiblingFolderNav || slugSegments.length >= 2) && (
              <AtualizacoesMonthFooterNav
                monthSlug={monthSlug}
                months={months}
                siblings={siblingNavItems.length > 1 ? siblingNavItems : undefined}
                currentSiblingSlug={currentFolderSlug}
                homeHref={homeParentHref}
                homeLabel="Home"
              />
            )}
          </div>
        </MusicLibraryBrowseShell>
      )}

      {!error && !data && !loading && <MusicasCenterLoading label="Carregando acervos…" />}

      {bulkLimitNotice ? (
        <div className="fixed inset-0 z-[10070] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="presentation" onClick={() => setBulkLimitNotice(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-amber-400/25 bg-[#12151a] p-5 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-full bg-amber-400/10 p-2 text-amber-300">
                <Download className="h-4 w-4" aria-hidden />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Limite de 50 músicas</h2>
                <p className="mt-2 text-sm leading-relaxed text-white/65">
                  Esta pasta possui mais de 50 músicas. O download da pasta pelo navegador fica disponível somente para pastas com até 50 músicas.
                </p>
                <p className="mt-3 text-xs text-white/40">
                  Use o botão Downloader para enviar o acervo completo.
                </p>
              </div>
            </div>
            <button type="button" onClick={() => setBulkLimitNotice(null)} className="mt-5 w-full rounded-full bg-[#60cdff] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-black">
              Entendi
            </button>
          </div>
        </div>
      ) : null}

      <BrowserPackDownloadConfirm
        open={browserConfirmOpen}
        trackCount={directTracks.length}
        onConfirm={() => {
          setBrowserConfirmOpen(false);
          void runBrowserPackDownload();
        }}
        onDismiss={() => {
          setBrowserConfirmOpen(false);
          showToast("Download cancelado — use o Downloader para melhor desempenho.");
        }}
        onPreferDownloader={() => {
          setBrowserConfirmOpen(false);
          showToast("Use o botão Downloader no topo para enviar com mais estabilidade.");
        }}
      />
    </div>
  );
}
