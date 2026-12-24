"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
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

const WAVEFORM_BARS_DESKTOP = 64;
const WAVEFORM_BARS_MOBILE = 44;

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/** Gera alturas determinísticas estilo Beatport a partir do ID da faixa (zero Web Audio / zero CPU). */
function buildWaveformBars(seedId: string, count: number): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedId.length; i += 1) {
    hash ^= seedId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i += 1) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const n = ((hash >>> 0) % 1000) / 1000;
    const pos = i / (count - 1);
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
  mode = "desktop",
}: {
  trackId: string;
  onSeek: (ratio: number) => Promise<void>;
  mode?: "desktop" | "mobile-bar" | "mobile-sheet";
}) {
  const { currentTime, duration, progress } = useVipMusicPlayerTime();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);
  const barCount = mode === "mobile-sheet" ? WAVEFORM_BARS_MOBILE : WAVEFORM_BARS_DESKTOP;
  const bars = useMemo(() => buildWaveformBars(trackId, barCount), [trackId, barCount]);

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
      setHoverRatio(null);
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
    }
  }, []);

  const activePct = Math.max(0, Math.min(100, progress));
  const previewTime = hoverRatio !== null && duration > 0 ? hoverRatio * duration : currentTime;

  if (mode === "mobile-bar") {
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
        className="relative flex h-4 w-full cursor-pointer items-start touch-none"
      >
        <div className="h-[3px] w-full bg-white/[0.1]">
          <div
            className="h-full bg-gradient-to-r from-[#01ff95] via-[#34d399] to-[#60cdff] transition-[width] duration-150 ease-linear"
            style={{ width: `${activePct}%` }}
          />
        </div>
      </div>
    );
  }

  if (mode === "mobile-sheet") {
    return (
      <div className="w-full">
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
          className="relative flex h-14 w-full cursor-pointer select-none items-center gap-[2.5px] touch-none py-1.5"
        >
          {bars.map((heightPct, idx) => {
            const barPct = ((idx + 0.5) / barCount) * 100;
            const played = barPct <= activePct;
            const hovered = hoverRatio !== null && barPct <= hoverRatio * 100;
            return (
              <span
                key={idx}
                style={{ height: `${heightPct}%` }}
                className={`min-w-[2px] flex-1 rounded-full transition-colors duration-75 ${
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
            className="pointer-events-none absolute inset-y-1 w-[2.5px] -translate-x-1/2 rounded-full bg-[#01ff95] shadow-[0_0_10px_rgba(1,255,149,0.75)]"
          />
        </div>

        <div className="mt-1 flex items-center justify-between font-mono text-[11px] tabular-nums">
          <span className="font-semibold text-white/80">{formatClock(previewTime)}</span>
          <span className="text-white/45">{formatClock(duration)}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <span className="w-10 shrink-0 text-right font-mono text-[11px] font-medium tabular-nums text-white/75">
        {formatClock(previewTime)}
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
          const barPct = ((idx + 0.5) / barCount) * 100;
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
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [mobileQueueOpen, setMobileQueueOpen] = useState(false);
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
      if (event.code === "Escape") {
        setMobileExpanded(false);
        setQueueOpen(false);
      } else if (event.code === "Space" && !event.metaKey && !event.ctrlKey && !event.altKey) {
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

  const handleStop = useCallback(() => {
    setQueueOpen(false);
    setMobileExpanded(false);
    setMobileQueueOpen(false);
    stop();
  }, [stop]);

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

  const folderTrailLabel =
    currentFolderBreadcrumbs.length > 0
      ? currentFolderBreadcrumbs.slice(-2).map((c) => c.label).join(" / ")
      : currentAlbumTitle;

  const toggleMute = () => {
    if (volume > 0) {
      lastVolumeRef.current = volume;
      setVolume(0);
    } else {
      setVolume(lastVolumeRef.current || 1);
    }
  };

  return (
    <>
      {/* Bottom-Sheet expansível exclusivo para mobile (< md) — experiência nativa de DJ deck */}
      {mobileExpanded ? (
        <div
          className="fixed inset-0 z-[60] flex flex-col justify-end bg-black/75 backdrop-blur-sm md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Controles completos do player"
          onClick={() => setMobileExpanded(false)}
        >
          <div
            className="flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-white/15 bg-[#0c0f14] text-white shadow-[0_-24px_60px_rgba(0,0,0,0.85)]"
            style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
            onClick={(event) => event.stopPropagation()}
          >
            {/* Alça superior + barra do sheet */}
            <div className="flex flex-col items-center px-5 pt-2.5 pb-2">
              <span className="h-1 w-10 rounded-full bg-white/20" aria-hidden />
              <div className="mt-2.5 flex w-full items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setMobileExpanded(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-white/75 active:scale-95"
                  aria-label="Minimizar player"
                >
                  <ChevronDown className="h-5 w-5" />
                </button>
                <div className="min-w-0 flex-1 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#01ff95]">
                    Tocando agora
                  </p>
                  {currentFolderHref && folderTrailLabel ? (
                    <Link
                      href={currentFolderHref}
                      onClick={() => setMobileExpanded(false)}
                      className="mt-0.5 inline-flex max-w-full items-center justify-center gap-1 truncate text-[11px] font-medium text-white/60 active:text-[#01ff95]"
                    >
                      <FolderOpen className="h-3 w-3 shrink-0 text-[#38bdf8]" />
                      <span className="truncate">{folderTrailLabel}</span>
                    </Link>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={handleStop}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-white/60 active:scale-95"
                  aria-label="Fechar player"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto px-5 pb-2 pt-2">
              {/* Capa + Metadados */}
              <div className="flex items-center gap-3.5">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#141820] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverSrc}
                    alt=""
                    width={64}
                    height={64}
                    className="h-full w-full object-cover"
                  />
                  {isBusy ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                      <Loader2 className="h-5 w-5 animate-spin text-[#01ff95]" />
                    </div>
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[15px] font-extrabold leading-snug tracking-[-0.02em] text-white">
                    {display.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/60">
                    <span className="truncate">{display.artist}</span>
                    {currentTrack?.bpm ? (
                      <span className="rounded-md bg-[#01ff95]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#01ff95]">
                        {currentTrack.bpm} BPM
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {error ? (
                <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300">
                  {error}
                </p>
              ) : null}

              {/* Waveform interativa full-width otimizada para toque */}
              <div className="mt-5">
                <DeckWaveformScrubber trackId={activeTrackId} onSeek={seek} mode="mobile-sheet" />
              </div>

              {/* Controles de transporte DJ (alvos grandes 44px–56px) */}
              <div className="mt-4 flex items-center justify-between px-1">
                <button
                  type="button"
                  onClick={() => void playPrevious()}
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-white/80 active:scale-95 active:bg-white/10"
                  aria-label="Faixa anterior"
                >
                  <SkipBack className="h-5 w-5 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={() => void seekBy(-10)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-white/70 active:scale-95 active:bg-white/10"
                  aria-label="Voltar 10 segundos"
                >
                  <RotateCcw className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-[#01ff95] text-[#05100a] shadow-[0_10px_28px_-6px_rgba(1,255,149,0.55)] active:scale-95"
                  aria-label={isPlaying ? "Pausar" : "Reproduzir"}
                >
                  {isBusy ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="h-6 w-6 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-6 w-6 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void seekBy(10)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-white/70 active:scale-95 active:bg-white/10"
                  aria-label="Avançar 10 segundos"
                >
                  <RotateCw className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={() => void playNext()}
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-white/80 active:scale-95 active:bg-white/10"
                  aria-label="Próxima faixa"
                >
                  <SkipForward className="h-5 w-5 fill-current" />
                </button>
              </div>

              {/* Ações rápidas mobile */}
              <div className="mt-5 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setMobileQueueOpen((v) => !v)}
                  className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition active:scale-95 ${
                    mobileQueueOpen
                      ? "border-[#01ff95]/50 bg-[#01ff95]/15 text-[#01ff95]"
                      : "border-white/10 bg-white/[0.04] text-white/80"
                  }`}
                >
                  <ListMusic className="h-4 w-4 shrink-0" />
                  <span className="truncate">{positionLabel ? `Fila ${positionLabel}` : "Fila"}</span>
                </button>

                {currentTrack && hasVip ? (
                  <>
                    <button
                      type="button"
                      disabled={downloading}
                      onClick={() => void handleDownloadCurrent()}
                      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-xs font-semibold text-white/85 active:scale-95 disabled:opacity-50"
                    >
                      {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 text-[#01ff95]" />}
                      <span>Baixar</span>
                    </button>

                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => void handleSendCurrentToDownloader()}
                      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-xs font-semibold text-white/85 active:scale-95 disabled:opacity-50"
                    >
                      {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MonitorDown className="h-4 w-4 text-[#38bdf8]" />}
                      <span>App</span>
                    </button>
                  </>
                ) : currentFolderHref ? (
                  <Link
                    href={currentFolderHref}
                    onClick={() => setMobileExpanded(false)}
                    className="col-span-2 inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-white/85 active:scale-95"
                  >
                    <FolderOpen className="h-4 w-4 text-[#01ff95]" />
                    Abrir pasta
                  </Link>
                ) : null}
              </div>

              {/* Fila da pasta dentro do sheet mobile */}
              {mobileQueueOpen && totalCount > 0 ? (
                <div className="mt-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11151c]">
                  <div className="max-h-56 divide-y divide-white/[0.05] overflow-y-auto">
                    {currentFolderTracks.map((track, idx) => {
                      const meta = getTrackDisplayMetadata(track);
                      const active = track.id === activeTrackId;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => void playTrackFromCurrentFolder(track.id)}
                          className={`flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left transition active:bg-white/[0.08] ${
                            active ? "bg-[#01ff95]/[0.11] text-white" : "text-white/80"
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
                        </button>
                      );
                    })}
                  </div>
                  {currentFolderHasMore ? (
                    <div className="border-t border-white/[0.06] p-2 text-center">
                      <button
                        type="button"
                        disabled={loadingMoreFolder}
                        onClick={() => void loadMoreCurrentFolder()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3 text-xs font-semibold text-white/85 disabled:opacity-50"
                      >
                        {loadingMoreFolder ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                        Carregar mais faixas
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Barra fixa inferior (Mini-player no mobile + Deck completo no desktop) */}
      <div
        className="fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.1] bg-[#0b0e13]/95 text-white shadow-[0_-12px_36px_rgba(0,0,0,0.7)] backdrop-blur-xl"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        role="region"
        aria-label="Player de áudio BRS"
      >
        {/* Fila da pasta atual no Google Drive (desktop popover) */}
        {queueOpen ? (
          <div className="mx-auto hidden max-w-[1600px] border-b border-white/[0.08] bg-[#11151c] px-5 py-3 md:block lg:px-8">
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

        {/* Barra de progresso mobile com área de toque confortável */}
        <div className="md:hidden">
          <DeckWaveformScrubber trackId={activeTrackId} onSeek={seek} mode="mobile-bar" />
        </div>

        {/* Mini-Player Mobile (< md) */}
        <div className="flex items-center gap-2 px-3 pb-2.5 pt-0.5 md:hidden">
          <button
            type="button"
            onClick={() => setMobileExpanded(true)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left active:opacity-80"
            aria-label="Expandir player completo"
          >
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#141820]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverSrc}
                alt=""
                width={40}
                height={40}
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
              <p className="truncate text-[13px] font-bold leading-tight text-white">
                {display.title}
              </p>
              <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-white/55">
                <span className="truncate">{display.artist}</span>
                <ChevronUp className="h-3 w-3 shrink-0 text-[#01ff95]" aria-hidden />
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#01ff95] text-[#05100a] shadow-[0_0_16px_rgba(1,255,149,0.3)] active:scale-95"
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
              onClick={() => void playNext()}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white/80 active:scale-95 active:bg-white/10"
              aria-label="Próxima faixa"
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </button>

            <button
              type="button"
              onClick={handleStop}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white/50 active:scale-95 active:bg-white/10"
              aria-label="Fechar player"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Deck Desktop (md+) */}
        <div className="mx-auto hidden max-w-[1600px] items-center gap-3 px-5 py-2 md:flex lg:px-8">
          {/* Esquerda: capa + título + hierarquia do Drive */}
          <div className="flex w-[30%] min-w-0 flex-none items-center gap-2.5">
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#141820]">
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
                {currentFolderHref && folderTrailLabel ? (
                  <>
                    <span className="text-white/25" aria-hidden>
                      ·
                    </span>
                    <Link
                      href={currentFolderHref}
                      title="Ir para esta pasta no Drive"
                      className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-[#38bdf8] transition hover:text-[#01ff95]"
                    >
                      <FolderOpen className="h-3 w-3 shrink-0" />
                      <span className="truncate">{folderTrailLabel}</span>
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
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => void playPrevious()}
                title="Faixa anterior (Shift + ←)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/70 transition hover:bg-white/[0.08] hover:text-white"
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
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#01ff95] text-[#05100a] shadow-[0_0_16px_rgba(1,255,149,0.3)] transition hover:scale-105 hover:bg-[#34ffa8] active:scale-95"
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

            <div className="flex min-w-0 flex-1">
              <DeckWaveformScrubber trackId={activeTrackId} onSeek={seek} mode="desktop" />
            </div>
          </div>

          {/* Direita: Fila do Drive + Download + BRS Downloader + Volume + Fechar */}
          <div className="flex shrink-0 items-center gap-1.5">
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
                {positionLabel ? <span>{positionLabel}</span> : null}
              </button>
            ) : null}

            {currentTrack && hasVip ? (
              <>
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => void handleDownloadCurrent()}
                  title="Baixar faixa atual"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-white/75 transition hover:border-[#01ff95]/40 hover:text-[#01ff95] disabled:opacity-50"
                  aria-label="Baixar faixa atual"
                >
                  {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                </button>

                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSendCurrentToDownloader()}
                  title="Enviar faixa atual ao BRS Downloader"
                  className="hidden h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-white/75 transition hover:border-[#38bdf8]/50 hover:text-[#38bdf8] disabled:opacity-50 lg:inline-flex"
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
    </>
  );
}
