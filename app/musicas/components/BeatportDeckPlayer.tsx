"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Download,
  FolderOpen,
  ListMusic,
  Loader2,
  MonitorDown,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { getTrackDisplayMetadata } from "../../lib/track-display-metadata";
import { PLACEHOLDER } from "../../lib/theme";
import { playerTrackCoverUrl } from "../lib/player-track-cover";
import { startBrowserTrackDownload } from "../lib/browser-download-file";
import { sendTrackToDownloader } from "../lib/send-to-downloader";
import { isDownloaderSendCancelled } from "./DownloaderBulkConfirm";
import { useDownloaderSync } from "./DownloaderSyncContext";
import { useMusicasSession } from "./MusicasSessionContext";
import { useMusicasToast } from "./MusicasToast";
import { useVipMusicPlayerControls, useVipMusicPlayerTime } from "./VipMusicPlayerContext";

const WAVEFORM_BARS = 64;

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/** Gera alturas determinísticas estilo Beatport a partir do ID da faixa (zero Web Audio / zero CPU). */
function buildWaveformBars(seedId: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedId.length; i += 1) {
    hash ^= seedId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < WAVEFORM_BARS; i += 1) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const n = ((hash >>> 0) % 1000) / 1000;
    // Envelope de música eletrônica/DJ: intro suave, corpo cheio, breakdown no meio, outro suave
    const pos = i / (WAVEFORM_BARS - 1);
    const introOutro = Math.min(1, pos * 6.5, (1 - pos) * 6.5);
    const breakdownDip = pos > 0.44 && pos < 0.56 ? 0.58 : 1;
    const height = Math.max(0.16, Math.min(1, (0.28 + n * 0.72) * (0.45 + 0.55 * introOutro) * breakdownDip));
    bars.push(Math.round(height * 100));
  }
  return bars;
}

const DeckWaveformScrubber = memo(function DeckWaveformScrubber({
  trackId,
  onSeek,
  compact = false,
}: {
  trackId: string;
  onSeek: (ratio: number) => Promise<void>;
  compact?: boolean;
}) {
  const { currentTime, duration, progress } = useVipMusicPlayerTime();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);
  const bars = useMemo(() => buildWaveformBars(trackId), [trackId]);

  const ratioFromClientX = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  }, []);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      draggingRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      const ratio = ratioFromClientX(event.clientX);
      setHoverRatio(ratio);
      void onSeek(ratio);
    },
    [onSeek, ratioFromClientX],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const ratio = ratioFromClientX(event.clientX);
      setHoverRatio(ratio);
      if (draggingRef.current) {
        void onSeek(ratio);
      }
    },
    [onSeek, ratioFromClientX],
  );

  const handlePointerUp = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) {
      draggingRef.current = false;
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
    }
  }, []);

  const activePct = Math.max(0, Math.min(100, progress));

  if (compact) {
    return (
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Progresso da faixa"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="group relative h-1.5 w-full cursor-pointer touch-none bg-white/[0.08]"
      >
        <div
          className="h-full bg-gradient-to-r from-[#01ff95] via-[#34d399] to-[#60cdff] transition-[width] duration-150 ease-linear"
          style={{ width: `${activePct}%` }}
        />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <span className="w-10 shrink-0 text-right font-mono text-[11px] font-medium tabular-nums text-white/75">
        {formatClock(hoverRatio !== null && duration > 0 ? hoverRatio * duration : currentTime)}
      </span>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Waveform de reprodução"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          if (!draggingRef.current) setHoverRatio(null);
        }}
        className="relative flex h-9 min-w-0 flex-1 cursor-pointer select-none items-center gap-[2px] touch-none py-1"
      >
        {bars.map((heightPct, idx) => {
          const barPct = ((idx + 0.5) / WAVEFORM_BARS) * 100;
          const played = barPct <= activePct;
          const hovered = hoverRatio !== null && barPct <= hoverRatio * 100;
          return (
            <span
              key={idx}
              style={{ height: `${heightPct}%` }}
              className={`min-w-[2px] flex-1 rounded-[1px] transition-colors duration-75 ${
                played
                  ? "bg-gradient-to-t from-[#01ff95] to-[#60cdff]"
                  : hovered
                    ? "bg-white/45"
                    : "bg-white/[0.18]"
              }`}
            />
          );
        })}

        <span
          aria-hidden
          style={{ left: `${activePct}%` }}
          className="pointer-events-none absolute inset-y-0.5 w-[2px] -translate-x-1/2 rounded-full bg-[#01ff95] shadow-[0_0_8px_rgba(1,255,149,0.7)]"
        />
      </div>

      <span className="w-10 shrink-0 font-mono text-[11px] tabular-nums text-white/45">
        {formatClock(duration)}
      </span>
    </div>
  );
});

export function BeatportDeckPlayer() {
  const {
    currentTrack,
    currentCoverUrl,
    currentAlbumTitle,
    currentFolderHref,
    currentFolderBreadcrumbs,
    currentFolderTracks,
    currentFolderHasMore,
    currentTrackIndex,
    loadingMoreFolder,
    loadMoreCurrentFolder,
    playTrackFromCurrentFolder,
    playingId,
    loadingId,
    isPlaying,
    error,
    volume,
    setVolume,
    toggleTrack,
    playingFolderId,
    playNext,
    playPrevious,
    pause,
    stop,
    seek,
    seekBy,
  } = useVipMusicPlayerControls();

  const { authenticated, hasVip, openLogin } = useMusicasSession();
  const { showToast } = useMusicasToast();
  const sync = useDownloaderSync();

  const [queueOpen, setQueueOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sending, setSending] = useState(false);
  const lastVolumeRef = useRef(1);

  const activeTrackId = currentTrack?.id ?? playingId ?? loadingId ?? null;
  const isBusy = Boolean(loadingId && loadingId === activeTrackId);

  const handleTogglePlay = useCallback(() => {
    if (!activeTrackId || !playingFolderId) return;
    if (isPlaying) {
      pause();
    } else {
      void toggleTrack(playingFolderId, activeTrackId);
    }
  }, [activeTrackId, isPlaying, pause, playingFolderId, toggleTrack]);

  // Atalhos de teclado estilo DJ deck (Espaço = play/pause, setas = ±10s, Shift+setas = faixa)
  useEffect(() => {
    if (!activeTrackId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.code === "Space" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        handleTogglePlay();
      } else if (event.code === "ArrowRight" && event.shiftKey) {
        event.preventDefault();
        void playNext();
      } else if (event.code === "ArrowLeft" && event.shiftKey) {
        event.preventDefault();
        void playPrevious();
      } else if (event.code === "ArrowRight" && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        void seekBy(10);
      } else if (event.code === "ArrowLeft" && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        void seekBy(-10);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTrackId, handleTogglePlay, playNext, playPrevious, seekBy]);

  // Fecha o drawer se parar o player
  useEffect(() => {
    if (!activeTrackId) setQueueOpen(false);
  }, [activeTrackId]);

  const handleDownloadCurrent = useCallback(async () => {
    if (!currentTrack || downloading) return;
    if (!authenticated) {
      openLogin();
      return;
    }
    if (!hasVip) {
      showToast("Plano VIP necessário para baixar.", "error");
      return;
    }
    setDownloading(true);
    try {
      await startBrowserTrackDownload(currentTrack);
      showToast("Download iniciado");
    } catch {
      showToast("Não foi possível baixar a faixa.", "error");
    } finally {
      window.setTimeout(() => setDownloading(false), 350);
    }
  }, [authenticated, currentTrack, downloading, hasVip, openLogin, showToast]);

  const handleSendCurrentToDownloader = useCallback(async () => {
    if (!currentTrack || sending) return;
    if (!authenticated) {
      openLogin();
      return;
    }
    if (!hasVip) {
      showToast("Plano VIP necessário para usar o BRS Downloader.", "error");
      return;
    }
    setSending(true);
    try {
      const relativePath =
        currentFolderBreadcrumbs.length > 0
          ? currentFolderBreadcrumbs.map((c) => c.label).join("/")
          : currentAlbumTitle || undefined;
      await sendTrackToDownloader(currentTrack, {
        relativePath,
        target: sync?.selectedTarget,
        devices: sync?.devices,
      });
      showToast("Enviado ao BRS Downloader");
      await sync?.refresh();
    } catch (err) {
      if (isDownloaderSendCancelled(err)) return;
      showToast(err instanceof Error ? err.message : "Erro ao enviar para o Downloader.", "error");
    } finally {
      setSending(false);
    }
  }, [
    authenticated,
    currentAlbumTitle,
    currentFolderBreadcrumbs,
    currentTrack,
    hasVip,
    openLogin,
    sending,
    showToast,
    sync,
  ]);

  if (!activeTrackId) return null;

  const display = currentTrack
    ? getTrackDisplayMetadata(currentTrack)
    : { title: "Carregando faixa…", artist: currentAlbumTitle ?? "BRS Pool" };
  const coverSrc = (currentTrack ? playerTrackCoverUrl(currentTrack) : currentCoverUrl) || PLACEHOLDER.trackCover;
  const totalCount = currentFolderTracks.length;
  const positionLabel =
    currentTrackIndex >= 0 && totalCount > 0
      ? `${String(currentTrackIndex + 1).padStart(2, "0")}/${String(totalCount).padStart(2, "0")}${currentFolderHasMore ? "+" : ""}`
      : null;

  const toggleMute = () => {
    if (volume > 0) {
      lastVolumeRef.current = volume;
      setVolume(0);
    } else {
      setVolume(lastVolumeRef.current || 1);
    }
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.12] bg-[#0e1013]/95 text-white shadow-[0_-10px_35px_rgba(0,0,0,0.65)] backdrop-blur-md"
      role="region"
      aria-label="Player de áudio BRS"
    >
      {/* Fila da pasta atual no Google Drive (popover sob demanda — zero custo quando fechado) */}
      {queueOpen ? (
        <div className="mx-auto max-w-[1600px] border-b border-white/[0.08] bg-[#13161b] px-3 py-3 sm:px-5 lg:px-8">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#01ff95]" />
              <span className="font-bold uppercase tracking-[0.12em] text-white/55">
                Fila do Drive
              </span>
              {currentFolderBreadcrumbs.length > 0 ? (
                <div className="flex min-w-0 items-center gap-1 overflow-x-auto text-white/80">
                  {currentFolderBreadcrumbs.map((crumb, index) => (
                    <span key={`${crumb.href}-${index}`} className="inline-flex items-center gap-1 whitespace-nowrap">
                      {index > 0 ? <ChevronRight className="h-3 w-3 text-white/30" /> : null}
                      <Link
                        href={crumb.href}
                        onClick={() => setQueueOpen(false)}
                        className="rounded px-1 py-0.5 text-[11px] font-medium text-white/80 transition hover:bg-white/[0.08] hover:text-[#01ff95]"
                      >
                        {crumb.label}
                      </Link>
                    </span>
                  ))}
                </div>
              ) : currentAlbumTitle ? (
                <span className="truncate font-semibold text-white/85">{currentAlbumTitle}</span>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              {currentFolderHref ? (
                <Link
                  href={currentFolderHref}
                  onClick={() => setQueueOpen(false)}
                  className="rounded-md border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-white/85 transition hover:border-[#01ff95]/40 hover:text-[#01ff95]"
                >
                  Abrir pasta
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => setQueueOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-white/55 transition hover:bg-white/[0.08] hover:text-white"
                aria-label="Fechar fila"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto pr-1">
            {currentFolderTracks.length === 0 ? (
              <p className="py-4 text-center text-xs text-white/45">Nenhuma faixa na fila desta pasta.</p>
            ) : (
              <div className="divide-y divide-white/[0.05]">
                {currentFolderTracks.map((track, idx) => {
                  const meta = getTrackDisplayMetadata(track);
                  const active = track.id === activeTrackId;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => void playTrackFromCurrentFolder(track.id)}
                      className={`flex w-full items-center gap-3 px-2.5 py-1.5 text-left transition ${
                        active
                          ? "bg-[#01ff95]/[0.11] text-white"
                          : "text-white/75 hover:bg-white/[0.05] hover:text-white"
                      }`}
                    >
                      <span className="w-6 shrink-0 font-mono text-[11px] tabular-nums text-white/40">
                        {active && isPlaying ? (
                          <span className="inline-block h-2 w-2 rounded-full bg-[#01ff95]" />
                        ) : (
                          String(idx + 1).padStart(2, "0")
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-xs font-semibold ${active ? "text-[#01ff95]" : "text-white/90"}`}>
                          {meta.title}
                        </p>
                        <p className="truncate text-[11px] text-white/45">{meta.artist}</p>
                      </div>
                      {track.styleName ? (
                        <span className="hidden shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-white/60 sm:inline">
                          {track.styleName}
                        </span>
                      ) : null}
                      {track.bpm ? (
                        <span className="shrink-0 font-mono text-[10px] tabular-nums text-white/45">
                          {track.bpm} BPM
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}

            {currentFolderHasMore ? (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  disabled={loadingMoreFolder}
                  onClick={() => void loadMoreCurrentFolder()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.05] px-3 py-1 text-[11px] font-semibold text-white/80 transition hover:border-[#01ff95]/40 hover:text-white disabled:opacity-50"
                >
                  {loadingMoreFolder ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                  Carregar mais faixas da pasta
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Barra fina de progresso no topo no mobile */}
      <div className="md:hidden">
        <DeckWaveformScrubber trackId={activeTrackId} onSeek={seek} compact />
      </div>

      {/* Deck principal */}
      <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-3 py-2 sm:px-5 lg:px-8">
        {/* Esquerda: capa + título + hierarquia do Drive */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5 md:w-[30%] md:flex-none">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-white/10 bg-[#181b20] sm:h-11 sm:w-11">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverSrc}
              alt=""
              width={44}
              height={44}
              className="h-full w-full object-cover"
              loading="lazy"
            />
            {isBusy ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                <Loader2 className="h-4 w-4 animate-spin text-[#01ff95]" />
              </div>
            ) : null}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[13px] font-bold leading-tight text-white">
                {display.title}
              </p>
              {currentTrack?.bpm ? (
                <span className="hidden shrink-0 rounded bg-[#01ff95]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#01ff95] lg:inline">
                  {currentTrack.bpm}
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/55">
              <span className="truncate">{display.artist}</span>
              {currentFolderHref && (currentAlbumTitle || currentFolderBreadcrumbs.length > 0) ? (
                <>
                  <span className="text-white/25" aria-hidden>
                    ·
                  </span>
                  <Link
                    href={currentFolderHref}
                    title="Ir para esta pasta no Drive"
                    className="hidden min-w-0 items-center gap-1 truncate font-medium text-[#60cdff] transition hover:text-[#01ff95] sm:inline-flex"
                  >
                    <FolderOpen className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {currentFolderBreadcrumbs.length > 0
                        ? currentFolderBreadcrumbs.slice(-2).map((c) => c.label).join(" / ")
                        : currentAlbumTitle}
                    </span>
                  </Link>
                </>
              ) : null}
            </div>
            {error ? (
              <p className="mt-0.5 truncate text-[10px] font-semibold text-rose-400">{error}</p>
            ) : null}
          </div>
        </div>

        {/* Centro: Controles de transporte + Waveform estilo Beatport */}
        <div className="flex items-center gap-2 md:min-w-0 md:flex-1 md:gap-3">
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => void playPrevious()}
              title="Faixa anterior (Shift + ←)"
              className="hidden h-8 w-8 items-center justify-center rounded-md text-white/70 transition hover:bg-white/[0.08] hover:text-white sm:inline-flex"
              aria-label="Faixa anterior"
            >
              <SkipBack className="h-4 w-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={() => void seekBy(-10)}
              title="Voltar 10s (←)"
              className="hidden h-8 w-8 items-center justify-center rounded-md text-white/55 transition hover:bg-white/[0.08] hover:text-white xl:inline-flex"
              aria-label="Voltar 10 segundos"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              title={isPlaying ? "Pausar (Espaço)" : "Reproduzir (Espaço)"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#01ff95] text-[#090d0b] shadow-[0_0_16px_rgba(1,255,149,0.3)] transition hover:scale-105 hover:bg-[#34ffa8] active:scale-95"
              aria-label={isPlaying ? "Pausar" : "Reproduzir"}
            >
              {isBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void seekBy(10)}
              title="Avançar 10s (→)"
              className="hidden h-8 w-8 items-center justify-center rounded-md text-white/55 transition hover:bg-white/[0.08] hover:text-white xl:inline-flex"
              aria-label="Avançar 10 segundos"
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => void playNext()}
              title="Próxima faixa (Shift + →)"
              className="flex h-8 w-8 items-center justify-center rounded-md text-white/75 transition hover:bg-white/[0.08] hover:text-white"
              aria-label="Próxima faixa"
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </button>
          </div>

          <div className="hidden min-w-0 flex-1 md:flex">
            <DeckWaveformScrubber trackId={activeTrackId} onSeek={seek} />
          </div>
        </div>

        {/* Direita: Fila do Drive + Download + BRS Downloader + Volume + Fechar */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {totalCount > 0 ? (
            <button
              type="button"
              onClick={() => setQueueOpen((v) => !v)}
              title="Fila da pasta no Google Drive"
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-[11px] font-semibold tabular-nums transition ${
                queueOpen
                  ? "border-[#01ff95]/50 bg-[#01ff95]/15 text-[#01ff95]"
                  : "border-white/10 bg-white/[0.04] text-white/75 hover:border-white/25 hover:text-white"
              }`}
              aria-label="Abrir fila da pasta"
            >
              <ListMusic className="h-3.5 w-3.5" />
              {positionLabel ? <span className="hidden sm:inline">{positionLabel}</span> : null}
            </button>
          ) : null}

          {currentTrack && hasVip ? (
            <>
              <button
                type="button"
                disabled={downloading}
                onClick={() => void handleDownloadCurrent()}
                title="Baixar faixa atual"
                className="hidden h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-white/75 transition hover:border-[#01ff95]/40 hover:text-[#01ff95] disabled:opacity-50 sm:inline-flex"
                aria-label="Baixar faixa atual"
              >
                {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                disabled={sending}
                onClick={() => void handleSendCurrentToDownloader()}
                title="Enviar faixa atual ao BRS Downloader"
                className="hidden h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-white/75 transition hover:border-[#60cdff]/50 hover:text-[#60cdff] disabled:opacity-50 lg:inline-flex"
                aria-label="Enviar para o BRS Downloader"
              >
                {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MonitorDown className="h-3.5 w-3.5" />}
              </button>
            </>
          ) : null}

          <div className="hidden items-center gap-1.5 pl-1 lg:flex">
            <button
              type="button"
              onClick={toggleMute}
              className="flex h-7 w-7 items-center justify-center rounded text-white/65 transition hover:text-white"
              aria-label={volume === 0 ? "Ativar som" : "Silenciar"}
            >
              {volume === 0 ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
              aria-label="Volume"
              className="h-1 w-16 cursor-pointer accent-[#01ff95]"
            />
          </div>

          <button
            type="button"
            onClick={stop}
            title="Parar e fechar player"
            className="flex h-8 w-8 items-center justify-center rounded-md text-white/50 transition hover:bg-white/[0.08] hover:text-white"
            aria-label="Fechar player"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
