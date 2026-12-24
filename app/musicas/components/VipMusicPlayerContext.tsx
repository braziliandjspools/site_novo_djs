"use client";

import {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useProtectedPlayer, type PlayerTimeSnapshot } from "../../hooks/useProtectedPlayer";
import type { PreviewTrack } from "../../lib/google-drive";
import { VIP_MUSIC_PREVIEW_SECONDS } from "../../lib/vip-music-preview";
import { useMediaSession } from "../lib/media-session";
import { playerTrackCoverUrl } from "../lib/player-track-cover";

export type DriveBreadcrumbItem = {
  label: string;
  href: string;
};

export type FolderPlaybackState = {
  tracks: PreviewTrack[];
  hasMore: boolean;
  loadMore: () => Promise<{ tracks: PreviewTrack[]; hasMore: boolean } | null | undefined | void>;
  /** Capa da pasta/álbum para Media Session / UI. */
  coverUrl?: string | null;
  /** Título do álbum/coleção exibido na notificação e no deck. */
  albumTitle?: string | null;
  /** Link direto da pasta no site (/musicas/atualizacoes/...). */
  folderHref?: string | null;
  /** Caminho completo na hierarquia do Google Drive. */
  folderBreadcrumbs?: DriveBreadcrumbItem[];
};

export type VipMusicPlayerControlsValue = {
  playingFolderId: string | null;
  playingId: string | null;
  loadingId: string | null;
  error: string | null;
  canPlay: boolean;
  canPlayFull: boolean;
  isPreviewMode: boolean;
  previewSeconds: number;
  previewEnded: boolean;
  currentTrack: PreviewTrack | null;
  isPlaying: boolean;
  currentCoverUrl: string | null;
  currentAlbumTitle: string | null;
  currentFolderHref: string | null;
  currentFolderBreadcrumbs: DriveBreadcrumbItem[];
  currentFolderTracks: PreviewTrack[];
  currentFolderHasMore: boolean;
  currentTrackIndex: number;
  loadingMoreFolder: boolean;
  volume: number;
  setVolume: (value: number) => void;
  seekBy: (deltaSeconds: number) => Promise<void>;
  seekToSeconds: (seconds: number) => Promise<void>;
  setFolderPlayback: (folderId: string, state: FolderPlaybackState) => void;
  registerTrackMeta: (track: PreviewTrack) => void;
  toggleTrack: (folderId: string, trackId: string) => Promise<void>;
  playQueue: (folderId: string, trackId: string, tracks: PreviewTrack[]) => Promise<void>;
  playTrackFromCurrentFolder: (trackId: string) => Promise<void>;
  loadMoreCurrentFolder: () => Promise<void>;
  /** Marca faixa para tocar após a atual (menu Adicionar à fila). */
  queueTrackNext: (folderId: string, trackId: string) => void;
  playNext: () => Promise<void>;
  playPrevious: () => Promise<void>;
  pause: () => void;
  /** Para a reprodução e limpa o estado do player. */
  stop: () => void;
  seek: (ratio: number) => Promise<void>;
  clearPreviewEnded: () => void;
  isFolderPlaying: (folderId: string) => boolean;
};

export type VipMusicPlayerContextValue = VipMusicPlayerControlsValue & PlayerTimeSnapshot;

type TimeStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => PlayerTimeSnapshot;
  getServerSnapshot: () => PlayerTimeSnapshot;
};

const EMPTY_TIME: PlayerTimeSnapshot = {
  currentTime: 0,
  duration: 0,
  progress: 0,
};

const EMPTY_BREADCRUMBS: DriveBreadcrumbItem[] = [];
const EMPTY_TRACKS: PreviewTrack[] = [];

const VipMusicPlayerControlsContext = createContext<VipMusicPlayerControlsValue | null>(null);
const VipMusicPlayerTimeStoreContext = createContext<TimeStore | null>(null);

const VipMediaSessionBridge = memo(function VipMediaSessionBridge({
  track,
  coverUrl,
  albumTitle,
  isPlaying,
  isActive,
  onPlay,
  onPause,
  onNext,
  onPrevious,
  onSeek,
  onSeekBy,
}: {
  track: PreviewTrack | null;
  coverUrl: string | null;
  albumTitle: string | null;
  isPlaying: boolean;
  isActive: boolean;
  onPlay: () => Promise<void>;
  onPause: () => void;
  onNext: () => Promise<void>;
  onPrevious: () => Promise<void>;
  onSeek: (seconds: number) => Promise<void>;
  onSeekBy: (offset: number) => Promise<void>;
}) {
  const { currentTime, duration } = useVipMusicPlayerTime();

  useMediaSession({
    track,
    coverUrl,
    albumTitle,
    isPlaying,
    isActive,
    duration,
    position: duration > 0 ? Math.min(currentTime, duration) : currentTime,
    handlers: {
      onPlay,
      onPause,
      onNext,
      onPrevious,
      onSeek,
      onSeekBy,
    },
  });

  return null;
});

type VipMusicPlayerProviderProps = {
  children: React.ReactNode;
  canPlayFull?: boolean;
  previewSeconds?: number;
};

export function VipMusicPlayerProvider({
  children,
  canPlayFull = false,
  previewSeconds = VIP_MUSIC_PREVIEW_SECONDS,
}: VipMusicPlayerProviderProps) {
  const foldersRef = useRef<Map<string, FolderPlaybackState>>(new Map());
  const trackMetaRef = useRef<Map<string, PreviewTrack>>(new Map());
  const [playingFolderId, setPlayingFolderId] = useState<string | null>(null);
  const [currentTrack, setCurrentTrack] = useState<PreviewTrack | null>(null);
  const [currentCoverUrl, setCurrentCoverUrl] = useState<string | null>(null);
  const [currentAlbumTitle, setCurrentAlbumTitle] = useState<string | null>(null);
  const [currentFolderHref, setCurrentFolderHref] = useState<string | null>(null);
  const [currentFolderBreadcrumbs, setCurrentFolderBreadcrumbs] =
    useState<DriveBreadcrumbItem[]>(EMPTY_BREADCRUMBS);
  const [currentFolderTracks, setCurrentFolderTracks] = useState<PreviewTrack[]>(EMPTY_TRACKS);
  const [currentFolderHasMore, setCurrentFolderHasMore] = useState(false);
  const [loadingMoreFolder, setLoadingMoreFolder] = useState(false);
  const [previewEnded, setPreviewEnded] = useState(false);

  const playingFolderIdRef = useRef<string | null>(null);
  const playRef = useRef<(trackId: string) => Promise<void>>(async () => {});
  const canPlayFullRef = useRef(canPlayFull);
  canPlayFullRef.current = canPlayFull;
  const previewSecondsRef = useRef(previewSeconds);
  previewSecondsRef.current = previewSeconds;
  /** Próxima faixa forçada pelo menu "Adicionar à fila". */
  const pendingNextIdRef = useRef<string | null>(null);

  /** Prévia de áudio desativada: sem VIP não reproduz. */
  const isPreviewMode = false;
  const advancingRef = useRef(false);

  const syncFolderVisuals = useCallback((folderId: string | null) => {
    if (!folderId) {
      setCurrentCoverUrl(null);
      setCurrentAlbumTitle(null);
      setCurrentFolderHref(null);
      setCurrentFolderBreadcrumbs(EMPTY_BREADCRUMBS);
      setCurrentFolderTracks(EMPTY_TRACKS);
      setCurrentFolderHasMore(false);
      return;
    }
    const folder = foldersRef.current.get(folderId);
    setCurrentCoverUrl(folder?.coverUrl?.trim() || null);
    setCurrentAlbumTitle(folder?.albumTitle?.trim() || null);
    setCurrentFolderHref(folder?.folderHref?.trim() || null);
    setCurrentFolderBreadcrumbs(
      folder?.folderBreadcrumbs && folder.folderBreadcrumbs.length > 0
        ? folder.folderBreadcrumbs
        : EMPTY_BREADCRUMBS,
    );
    setCurrentFolderTracks(folder?.tracks ?? EMPTY_TRACKS);
    setCurrentFolderHasMore(Boolean(folder?.hasMore));
  }, []);

  const playNextAfter = useCallback(
    async (endedTrackId: string) => {
      if (advancingRef.current) return;
      advancingRef.current = true;

      try {
        const folderId = playingFolderIdRef.current;
        if (!folderId) {
          if (!canPlayFullRef.current) setPreviewEnded(true);
          return;
        }

        const folder = foldersRef.current.get(folderId);
        if (!folder) {
          if (!canPlayFullRef.current) setPreviewEnded(true);
          return;
        }

        const pendingId = pendingNextIdRef.current;
        if (pendingId) {
          pendingNextIdRef.current = null;
          const pending = folder.tracks.find((track) => track.id === pendingId);
          if (pending) {
            setPreviewEnded(false);
            setCurrentTrack(pending);
            await playRef.current(pending.id);
            return;
          }
        }

        let tracks = folder.tracks;
        let index = tracks.findIndex((track) => track.id === endedTrackId);

        if (index >= 0 && index < tracks.length - 1) {
          const next = tracks[index + 1];
          setPreviewEnded(false);
          setCurrentTrack(next);
          await playRef.current(next.id);
          return;
        }

        if (folder.hasMore && index === tracks.length - 1) {
          setLoadingMoreFolder(true);
          try {
            const loaded = await folder.loadMore();
            if (loaded) {
              tracks = loaded.tracks;
              for (const t of loaded.tracks) trackMetaRef.current.set(t.id, t);
              foldersRef.current.set(folderId, {
                ...folder,
                tracks: loaded.tracks,
                hasMore: loaded.hasMore,
              });
              syncFolderVisuals(folderId);
            } else {
              const updated = foldersRef.current.get(folderId);
              if (!updated) {
                if (!canPlayFullRef.current) setPreviewEnded(true);
                return;
              }
              tracks = updated.tracks;
            }
          } finally {
            setLoadingMoreFolder(false);
          }

          index = tracks.findIndex((track) => track.id === endedTrackId);
          if (index >= 0 && index < tracks.length - 1) {
            const next = tracks[index + 1];
            setPreviewEnded(false);
            setCurrentTrack(next);
            await playRef.current(next.id);
            return;
          }
        }

        if (!canPlayFullRef.current) setPreviewEnded(true);
      } catch {
        if (!canPlayFullRef.current) setPreviewEnded(true);
      } finally {
        advancingRef.current = false;
      }
    },
    [syncFolderVisuals],
  );

  const handleEnded = useCallback(
    (endedTrackId: string) => {
      void playNextAfter(endedTrackId);
    },
    [playNextAfter],
  );

  const player = useProtectedPlayer({
    getStreamUrl: (id) => `/api/musicas/stream/${id}`,
    emitTimeToState: false,
    onEnded: (trackId) => {
      void handleEnded(trackId);
    },
  });

  const playerPlay = player.play;
  const playerPause = player.pause;
  const playerSeek = player.seek;
  const playerGetTimeSnapshot = player.getTimeSnapshot;

  playRef.current = async (trackId: string) => {
    setPreviewEnded(false);
    setCurrentTrack(trackMetaRef.current.get(trackId) ?? null);
    try {
      await playerPlay(trackId);
    } catch {
      /* erro registrado no state do player */
    }
  };

  const setFolderPlayback = useCallback(
    (folderId: string, state: FolderPlaybackState) => {
      const prev = foldersRef.current.get(folderId);
      const merged: FolderPlaybackState = {
        ...state,
        coverUrl: state.coverUrl ?? prev?.coverUrl,
        albumTitle: state.albumTitle ?? prev?.albumTitle,
        folderHref: state.folderHref ?? prev?.folderHref,
        folderBreadcrumbs:
          state.folderBreadcrumbs && state.folderBreadcrumbs.length > 0
            ? state.folderBreadcrumbs
            : prev?.folderBreadcrumbs,
      };
      foldersRef.current.set(folderId, merged);
      for (const track of state.tracks) {
        trackMetaRef.current.set(track.id, track);
      }
      if (playingFolderIdRef.current === folderId) {
        syncFolderVisuals(folderId);
      }
    },
    [syncFolderVisuals],
  );

  const registerTrackMeta = useCallback((track: PreviewTrack) => {
    trackMetaRef.current.set(track.id, track);
  }, []);

  const playQueue = useCallback(
    async (folderId: string, trackId: string, tracks: PreviewTrack[]) => {
      if (!canPlayFullRef.current) return;
      for (const track of tracks) {
        trackMetaRef.current.set(track.id, track);
      }
      const existing = foldersRef.current.get(folderId);
      foldersRef.current.set(folderId, {
        tracks,
        hasMore: false,
        loadMore: async () => {},
        coverUrl: existing?.coverUrl,
        albumTitle: existing?.albumTitle,
        folderHref: existing?.folderHref,
        folderBreadcrumbs: existing?.folderBreadcrumbs,
      });
      playingFolderIdRef.current = folderId;
      setPlayingFolderId(folderId);
      syncFolderVisuals(folderId);
      setCurrentTrack(tracks.find((track) => track.id === trackId) ?? null);
      setPreviewEnded(false);
      try {
        await playerPlay(trackId);
      } catch {
        /* erro registrado no state do player */
      }
    },
    [playerPlay, syncFolderVisuals],
  );

  const toggleTrack = useCallback(
    async (folderId: string, trackId: string) => {
      if (!canPlayFullRef.current) return;
      if (player.playingId === trackId && playingFolderIdRef.current === folderId) {
        playerPause();
        return;
      }
      playingFolderIdRef.current = folderId;
      setPlayingFolderId(folderId);
      syncFolderVisuals(folderId);
      setCurrentTrack(trackMetaRef.current.get(trackId) ?? null);
      setPreviewEnded(false);
      try {
        await playerPlay(trackId);
      } catch {
        /* erro registrado no state do player */
      }
    },
    [player.playingId, playerPause, playerPlay, syncFolderVisuals],
  );

  const playTrackFromCurrentFolder = useCallback(
    async (trackId: string) => {
      const folderId = playingFolderIdRef.current;
      if (!folderId) return;
      await toggleTrack(folderId, trackId);
    },
    [toggleTrack],
  );

  const loadMoreCurrentFolder = useCallback(async () => {
    const folderId = playingFolderIdRef.current;
    if (!folderId || loadingMoreFolder) return;
    const folder = foldersRef.current.get(folderId);
    if (!folder || !folder.hasMore) return;
    setLoadingMoreFolder(true);
    try {
      const loaded = await folder.loadMore();
      if (loaded) {
        for (const t of loaded.tracks) trackMetaRef.current.set(t.id, t);
        foldersRef.current.set(folderId, {
          ...folder,
          tracks: loaded.tracks,
          hasMore: loaded.hasMore,
        });
        syncFolderVisuals(folderId);
      }
    } finally {
      setLoadingMoreFolder(false);
    }
  }, [loadingMoreFolder, syncFolderVisuals]);

  const queueTrackNext = useCallback(
    (folderId: string, trackId: string) => {
      if (!canPlayFullRef.current) return;
      if (playingFolderIdRef.current !== folderId || !player.playingId) {
        void toggleTrack(folderId, trackId);
        return;
      }
      pendingNextIdRef.current = trackId;
    },
    [player.playingId, toggleTrack],
  );

  const playNext = useCallback(async () => {
    const id = player.playingId ?? currentTrack?.id;
    if (!id) return;
    await playNextAfter(id);
  }, [player.playingId, currentTrack?.id, playNextAfter]);

  const playPrevious = useCallback(async () => {
    const folderId = playingFolderIdRef.current;
    if (!folderId) return;
    const folder = foldersRef.current.get(folderId);
    if (!folder) return;

    const activeId = player.playingId ?? currentTrack?.id;
    if (!activeId) return;

    if (playerGetTimeSnapshot().currentTime > 3) {
      await playerSeek(0);
      if (!player.playingId) {
        try {
          await playerPlay(activeId);
        } catch {
          /* ignore */
        }
      }
      return;
    }

    const index = folder.tracks.findIndex((track) => track.id === activeId);
    if (index <= 0) {
      await playerSeek(0);
      if (!player.playingId) {
        try {
          await playerPlay(activeId);
        } catch {
          /* ignore */
        }
      }
      return;
    }

    const prev = folder.tracks[index - 1];
    if (!prev) return;
    setPreviewEnded(false);
    setCurrentTrack(prev);
    try {
      await playerPlay(prev.id);
    } catch {
      /* ignore */
    }
  }, [currentTrack?.id, player.playingId, playerGetTimeSnapshot, playerPlay, playerSeek]);

  const seek = useCallback(
    async (ratio: number) => {
      const rawDuration = playerGetTimeSnapshot().duration || player.duration;
      const limit = previewSecondsRef.current;

      if (!canPlayFullRef.current) {
        const effectiveDuration =
          Number.isFinite(rawDuration) && rawDuration > 0 ? Math.min(rawDuration, limit) : limit;
        const targetTime = Math.max(0, Math.min(1, ratio)) * effectiveDuration;
        const fullDuration = Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : limit;
        await playerSeek(Math.min(1, targetTime / fullDuration));
        return;
      }

      await playerSeek(ratio);
    },
    [player.duration, playerGetTimeSnapshot, playerSeek],
  );

  const seekToSeconds = useCallback(
    async (seconds: number) => {
      const rawDuration = playerGetTimeSnapshot().duration || player.duration;
      if (!Number.isFinite(rawDuration) || rawDuration <= 0) return;
      const clamped = Math.max(0, Math.min(seconds, rawDuration));
      await playerSeek(clamped / rawDuration);
    },
    [player.duration, playerGetTimeSnapshot, playerSeek],
  );

  const seekBySeconds = useCallback(
    async (offset: number) => {
      const now = playerGetTimeSnapshot().currentTime;
      await seekToSeconds(now + offset);
    },
    [playerGetTimeSnapshot, seekToSeconds],
  );

  const isFolderPlaying = useCallback(
    (folderId: string) =>
      playingFolderId === folderId && (player.playingId !== null || player.loadingId !== null),
    [playingFolderId, player.playingId, player.loadingId],
  );

  useEffect(() => {
    if (player.playingId) {
      setCurrentTrack((prev) => trackMetaRef.current.get(player.playingId!) ?? prev);
    }
  }, [player.playingId]);

  const clearPreviewEnded = useCallback(() => setPreviewEnded(false), []);

  const stop = useCallback(() => {
    playerPause();
    playingFolderIdRef.current = null;
    setPlayingFolderId(null);
    setCurrentTrack(null);
    syncFolderVisuals(null);
    setPreviewEnded(false);
  }, [playerPause, syncFolderVisuals]);

  const currentTrackIndex = useMemo(() => {
    const id = currentTrack?.id ?? player.playingId ?? player.loadingId;
    if (!id || currentFolderTracks.length === 0) return -1;
    return currentFolderTracks.findIndex((t) => t.id === id);
  }, [currentFolderTracks, currentTrack?.id, player.loadingId, player.playingId]);

  const isPlaying = player.playingId !== null && player.loadingId === null;
  const mediaSessionPlaying =
    Boolean(currentTrack) && (player.loadingId !== null || player.playingId !== null);
  const mediaActive =
    Boolean(currentTrack) || Boolean(player.loadingId) || Boolean(player.playingId);

  const handleMediaPlay = useCallback(async () => {
    if (!canPlayFullRef.current) return;
    const id = currentTrack?.id;
    if (!id) return;
    try {
      await playerPlay(id);
    } catch {
      /* ignore */
    }
  }, [currentTrack?.id, playerPlay]);

  const timeStore = useMemo<TimeStore>(
    () => ({
      subscribe: player.subscribeTime,
      getSnapshot: player.getTimeSnapshot,
      getServerSnapshot: () => EMPTY_TIME,
    }),
    [player.getTimeSnapshot, player.subscribeTime],
  );

  const controlsValue = useMemo<VipMusicPlayerControlsValue>(
    () => ({
      playingFolderId,
      playingId: player.playingId,
      loadingId: player.loadingId,
      error: player.error,
      canPlay: canPlayFull,
      canPlayFull,
      isPreviewMode,
      previewSeconds,
      previewEnded,
      currentTrack,
      isPlaying,
      currentCoverUrl,
      currentAlbumTitle,
      currentFolderHref,
      currentFolderBreadcrumbs,
      currentFolderTracks,
      currentFolderHasMore,
      currentTrackIndex,
      loadingMoreFolder,
      volume: player.volume,
      setVolume: player.setVolume,
      seekBy: seekBySeconds,
      seekToSeconds,
      setFolderPlayback,
      registerTrackMeta,
      toggleTrack,
      playQueue,
      playTrackFromCurrentFolder,
      loadMoreCurrentFolder,
      queueTrackNext,
      playNext,
      playPrevious,
      pause: playerPause,
      stop,
      seek,
      clearPreviewEnded,
      isFolderPlaying,
    }),
    [
      playingFolderId,
      player.playingId,
      player.loadingId,
      player.error,
      player.volume,
      player.setVolume,
      canPlayFull,
      isPreviewMode,
      previewSeconds,
      previewEnded,
      currentTrack,
      isPlaying,
      currentCoverUrl,
      currentAlbumTitle,
      currentFolderHref,
      currentFolderBreadcrumbs,
      currentFolderTracks,
      currentFolderHasMore,
      currentTrackIndex,
      loadingMoreFolder,
      seekBySeconds,
      seekToSeconds,
      setFolderPlayback,
      registerTrackMeta,
      toggleTrack,
      playQueue,
      playTrackFromCurrentFolder,
      loadMoreCurrentFolder,
      queueTrackNext,
      playNext,
      playPrevious,
      playerPause,
      stop,
      seek,
      clearPreviewEnded,
      isFolderPlaying,
    ],
  );

  const mediaCover = currentTrack ? playerTrackCoverUrl(currentTrack) : currentCoverUrl;
  const mediaAlbum = currentAlbumTitle || currentTrack?.album || currentTrack?.pack || null;

  return (
    <VipMusicPlayerTimeStoreContext.Provider value={timeStore}>
      <VipMusicPlayerControlsContext.Provider value={controlsValue}>
        <VipMediaSessionBridge
          track={currentTrack}
          coverUrl={mediaCover}
          albumTitle={mediaAlbum}
          isPlaying={mediaSessionPlaying}
          isActive={mediaActive}
          onPlay={handleMediaPlay}
          onPause={playerPause}
          onNext={playNext}
          onPrevious={playPrevious}
          onSeek={seekToSeconds}
          onSeekBy={seekBySeconds}
        />
        {children}
      </VipMusicPlayerControlsContext.Provider>
    </VipMusicPlayerTimeStoreContext.Provider>
  );
}

/**
 * Controles e metadados do player SEM ticks de tempo (0 re-renders durante a reprodução).
 * Use este hook em listas de faixas, páginas de pastas e botões de play.
 */
export function useVipMusicPlayerControls(): VipMusicPlayerControlsValue {
  const ctx = useContext(VipMusicPlayerControlsContext);
  if (!ctx) throw new Error("useVipMusicPlayerControls must be used within VipMusicPlayerProvider");
  return ctx;
}

/**
 * Assinatura isolada de tempo/progresso (via useSyncExternalStore).
 * Use apenas no scrubber/waveform do player.
 */
export function useVipMusicPlayerTime(): PlayerTimeSnapshot {
  const store = useContext(VipMusicPlayerTimeStoreContext);
  if (!store) throw new Error("useVipMusicPlayerTime must be used within VipMusicPlayerProvider");
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}

/** Hook completo compatível com consumidores legados (controles + tempo). */
export function useVipMusicPlayer(): VipMusicPlayerContextValue {
  const controls = useVipMusicPlayerControls();
  const time = useVipMusicPlayerTime();
  return useMemo(() => ({ ...controls, ...time }), [controls, time]);
}
