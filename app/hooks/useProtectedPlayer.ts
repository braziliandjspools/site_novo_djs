"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type PlayerState = {
  playingId: string | null;
  loadingId: string | null;
  currentTime: number;
  duration: number;
  error: string | null;
};

export type PlayerTimeSnapshot = {
  currentTime: number;
  duration: number;
  progress: number;
};

type UseProtectedPlayerOptions = {
  streamEndpoint?: string;
  getStreamUrl?: (id: string) => string;
  onEnded?: (trackId: string) => void;
  /**
   * Quando false, ticks de tempo (timeupdate) NÃO disparam setState no hook;
   * os consumidores de tempo usam subscribeTime/getTimeSnapshot (0 re-renders no restante da árvore).
   */
  emitTimeToState?: boolean;
};

const EMPTY_TIME_SNAPSHOT: PlayerTimeSnapshot = {
  currentTime: 0,
  duration: 0,
  progress: 0,
};

function looksLikeAudio(data: ArrayBuffer): boolean {
  if (data.byteLength < 4) return false;
  const u8 = new Uint8Array(data, 0, Math.min(data.byteLength, 16));
  const isId3 = u8[0] === 0x49 && u8[1] === 0x44 && u8[2] === 0x33;
  const isMp3Frame = u8[0] === 0xff && (u8[1] & 0xe0) === 0xe0;
  if (isId3 || isMp3Frame) return true;
  const isWav = u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46;
  if (isWav) return true;
  const isFlac = u8[0] === 0x66 && u8[1] === 0x4c && u8[2] === 0x61 && u8[3] === 0x43;
  if (isFlac) return true;
  const isOgg = u8[0] === 0x4f && u8[1] === 0x67 && u8[2] === 0x67 && u8[3] === 0x53;
  if (isOgg) return true;
  const head = new TextDecoder().decode(u8);
  return !head.includes("<!DOCTYPE") && !head.startsWith("{");
}

export function useProtectedPlayer(options?: UseProtectedPlayerOptions) {
  const streamEndpoint = options?.streamEndpoint ?? "/api/stream";
  const getStreamUrl = options?.getStreamUrl;
  const useMediaElement = Boolean(getStreamUrl);
  const emitTimeToState = options?.emitTimeToState ?? true;

  const onEndedRef = useRef(options?.onEnded);
  useEffect(() => {
    onEndedRef.current = options?.onEnded;
  }, [options?.onEnded]);

  const ctxRef = useRef<AudioContext | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const startAtRef = useRef(0);
  const offsetRef = useRef(0);
  const trackIdRef = useRef<string | null>(null);
  const playingIdRef = useRef<string | null>(null);
  const playSeqRef = useRef(0);
  const progressTimerRef = useRef<number | null>(null);
  const stoppingRef = useRef(false);
  const volumeRef = useRef(1);
  const lastEmitMsRef = useRef(0);

  // Store externo de tempo para consumidores isolados (scrubber/waveform) sem re-renderizar a lista.
  const timeSnapshotRef = useRef<PlayerTimeSnapshot>(EMPTY_TIME_SNAPSHOT);
  const timeListenersRef = useRef<Set<() => void>>(new Set());

  const [state, setState] = useState<PlayerState>({
    playingId: null,
    loadingId: null,
    currentTime: 0,
    duration: 0,
    error: null,
  });
  const [volume, setVolumeState] = useState(1);

  const emitTime = useCallback(
    (currentTime: number, duration: number, force = false) => {
      const safeTime = Number.isFinite(currentTime) && currentTime > 0 ? currentTime : 0;
      const safeDur = Number.isFinite(duration) && duration > 0 ? duration : 0;
      const progress = safeDur > 0 ? Math.min(100, (safeTime / safeDur) * 100) : 0;

      const prev = timeSnapshotRef.current;
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const durationChanged = Math.abs(prev.duration - safeDur) > 0.05;
      if (
        !force &&
        !durationChanged &&
        now - lastEmitMsRef.current < 160 &&
        Math.abs(prev.currentTime - safeTime) < 0.15
      ) {
        return;
      }
      lastEmitMsRef.current = now;

      if (
        Math.abs(prev.currentTime - safeTime) < 0.01 &&
        Math.abs(prev.duration - safeDur) < 0.01
      ) {
        return;
      }

      timeSnapshotRef.current = {
        currentTime: safeTime,
        duration: safeDur,
        progress,
      };

      for (const listener of timeListenersRef.current) {
        listener();
      }

      if (emitTimeToState) {
        setState((s) =>
          s.currentTime === safeTime && s.duration === safeDur
            ? s
            : { ...s, currentTime: safeTime, duration: safeDur },
        );
      } else if (durationChanged) {
        setState((s) => (s.duration === safeDur ? s : { ...s, duration: safeDur }));
      }
    },
    [emitTimeToState],
  );

  const subscribeTime = useCallback((listener: () => void) => {
    timeListenersRef.current.add(listener);
    return () => {
      timeListenersRef.current.delete(listener);
    };
  }, []);

  const getTimeSnapshot = useCallback(() => timeSnapshotRef.current, []);

  const revokeObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const clearTimer = useCallback(() => {
    if (progressTimerRef.current !== null) {
      window.clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  }, []);

  const stopSource = useCallback(() => {
    if (useMediaElement) {
      const audio = audioRef.current;
      if (audio) {
        stoppingRef.current = true;
        audio.pause();
        stoppingRef.current = false;
      }
      return;
    }

    if (sourceRef.current) {
      stoppingRef.current = true;
      try {
        sourceRef.current.stop();
      } catch {
        /* already stopped */
      }
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
  }, [useMediaElement]);

  const handleNaturalEnd = useCallback(() => {
    const endedId = trackIdRef.current;
    playingIdRef.current = null;
    offsetRef.current = 0;
    clearTimer();
    emitTime(0, timeSnapshotRef.current.duration, true);
    setState((prev) => ({
      ...prev,
      playingId: null,
      loadingId: null,
      currentTime: 0,
    }));
    if (endedId) {
      onEndedRef.current?.(endedId);
    }
  }, [clearTimer, emitTime]);

  const failLoad = useCallback((id: string, message?: string) => {
    playingIdRef.current = null;
    setState((prev) => ({
      ...prev,
      playingId: prev.playingId === id ? null : prev.playingId,
      loadingId: prev.loadingId === id ? null : prev.loadingId,
      error: message?.trim() || "Não foi possível carregar a faixa.",
    }));
  }, []);

  const ensureAudioElement = useCallback(() => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio();
    audio.preload = "auto";
    audio.volume = volumeRef.current;

    audio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        emitTime(audio.currentTime, audio.duration, true);
      }
    });

    audio.addEventListener("durationchange", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        emitTime(audio.currentTime, audio.duration, true);
      }
    });

    audio.addEventListener("timeupdate", () => {
      if (stoppingRef.current) return;
      const dur = Number.isFinite(audio.duration) ? audio.duration : timeSnapshotRef.current.duration;
      emitTime(audio.currentTime, dur);
    });

    audio.addEventListener("playing", () => {
      const id = trackIdRef.current;
      if (!id) return;
      playingIdRef.current = id;
      const dur = Number.isFinite(audio.duration) ? audio.duration : timeSnapshotRef.current.duration;
      emitTime(audio.currentTime, dur, true);
      setState((prev) =>
        prev.playingId === id && prev.loadingId === null && prev.error === null
          ? prev
          : {
              ...prev,
              playingId: id,
              loadingId: null,
              duration: dur > 0 ? dur : prev.duration,
              error: null,
            },
      );
    });

    audio.addEventListener("waiting", () => {
      const id = trackIdRef.current;
      if (!id || audio.paused) return;
      setState((prev) => (prev.loadingId === id ? prev : { ...prev, loadingId: id }));
    });

    audio.addEventListener("ended", () => {
      if (stoppingRef.current) return;
      handleNaturalEnd();
    });

    audio.addEventListener("error", () => {
      if (stoppingRef.current || !audio.src || audio.error?.code === MediaError.MEDIA_ERR_ABORTED) return;
      const id = trackIdRef.current;
      if (id) failLoad(id);
    });

    audioRef.current = audio;
    return audio;
  }, [emitTime, failLoad, handleNaturalEnd]);

  const tickBuffer = useCallback(() => {
    const ctx = ctxRef.current;
    const buffer = bufferRef.current;
    if (!ctx || !buffer || !sourceRef.current) {
      clearTimer();
      return;
    }

    const elapsed = ctx.currentTime - startAtRef.current;
    const current = Math.min(buffer.duration, offsetRef.current + elapsed);
    emitTime(current, buffer.duration);

    if (current >= buffer.duration) {
      clearTimer();
    }
  }, [clearTimer, emitTime]);

  const startBufferPolling = useCallback(() => {
    clearTimer();
    progressTimerRef.current = window.setInterval(tickBuffer, 200);
  }, [clearTimer, tickBuffer]);

  const getContext = useCallback(() => {
    if (!ctxRef.current || ctxRef.current.state === "closed") {
      ctxRef.current = new AudioContext();
      gainRef.current = null;
    }
    if (!gainRef.current) {
      const gain = ctxRef.current.createGain();
      gain.gain.value = volumeRef.current;
      gain.connect(ctxRef.current.destination);
      gainRef.current = gain;
    }
    return ctxRef.current;
  }, []);

  const ensureContextRunning = useCallback(async () => {
    if (useMediaElement) return;
    const ctx = getContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
  }, [getContext, useMediaElement]);

  const loadTrackBuffer = useCallback(
    async (id: string, seq: number) => {
      try {
        const isLocalSrc = id.startsWith("/");
        const res = isLocalSrc
          ? await fetch(id, { cache: "force-cache" })
          : await fetch(streamEndpoint, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id }),
              cache: "no-store",
            });

        if (seq !== playSeqRef.current) return false;
        if (!res.ok) throw new Error("Stream indisponível");

        const data = await res.arrayBuffer();
        if (seq !== playSeqRef.current) return false;
        if (!looksLikeAudio(data)) throw new Error("Resposta inválida do servidor");

        const ctx = getContext();
        stopSource();

        const decoded = await ctx.decodeAudioData(data.slice(0));
        if (seq !== playSeqRef.current) return false;

        bufferRef.current = decoded;
        trackIdRef.current = id;
        offsetRef.current = 0;
        emitTime(0, decoded.duration, true);

        setState((prev) => ({
          ...prev,
          loadingId: null,
          duration: decoded.duration,
          currentTime: 0,
          error: null,
        }));
        return true;
      } catch {
        if (seq === playSeqRef.current) failLoad(id);
        return false;
      }
    },
    [emitTime, failLoad, getContext, stopSource, streamEndpoint],
  );

  const playBufferNode = useCallback(async () => {
    const ctx = getContext();
    const buffer = bufferRef.current;
    if (!buffer) return false;

    stopSource();
    await ensureContextRunning();

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = gainRef.current;
    if (gain) {
      source.connect(gain);
    } else {
      source.connect(ctx.destination);
    }
    source.onended = () => {
      if (stoppingRef.current) {
        stoppingRef.current = false;
        sourceRef.current = null;
        clearTimer();
        return;
      }

      sourceRef.current = null;
      handleNaturalEnd();
    };

    startAtRef.current = ctx.currentTime;
    source.start(0, offsetRef.current);
    sourceRef.current = source;

    startBufferPolling();
    return true;
  }, [clearTimer, ensureContextRunning, getContext, handleNaturalEnd, startBufferPolling, stopSource]);

  const play = useCallback(
    async (id: string) => {
      const seq = ++playSeqRef.current;

      if (useMediaElement) {
        const audio = ensureAudioElement();
        const isSameTrack = trackIdRef.current === id && Boolean(audio.src);

        setState((prev) => ({
          ...prev,
          error: null,
          loadingId: isSameTrack && audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA ? null : id,
          playingId: isSameTrack ? prev.playingId : null,
        }));

        if (!isSameTrack) {
          stopSource();
          revokeObjectUrl();
          trackIdRef.current = id;
          offsetRef.current = 0;
          emitTime(0, 0, true);

          // Inicia o stream e o play() imediatamente no gesto de clique sem bloquear em loadedmetadata.
          const src = id.startsWith("/") ? id : getStreamUrl!(id);
          audio.src = src;
        }

        try {
          await audio.play();
        } catch (err) {
          if (seq !== playSeqRef.current) return;
          // AbortError ocorre quando outra faixa substitui esta antes do play resolver.
          if (err instanceof DOMException && err.name === "AbortError") return;
          failLoad(id);
          return;
        }

        if (seq !== playSeqRef.current) {
          audio.pause();
          return;
        }

        playingIdRef.current = id;
        const dur = Number.isFinite(audio.duration) ? audio.duration : timeSnapshotRef.current.duration;
        emitTime(audio.currentTime, dur, true);
        setState((prev) => ({
          ...prev,
          playingId: id,
          loadingId: null,
          duration: dur > 0 ? dur : prev.duration,
          error: null,
        }));
        return;
      }

      // Modo Web Audio (fallback para streams POST)
      setState((prev) => ({
        ...prev,
        error: null,
        loadingId: trackIdRef.current === id ? null : id,
        playingId: trackIdRef.current === id ? prev.playingId : null,
      }));
      await ensureContextRunning();
      if (seq !== playSeqRef.current) return;

      if (trackIdRef.current !== id) {
        const loaded = await loadTrackBuffer(id, seq);
        if (!loaded || seq !== playSeqRef.current) return;
      }

      const started = await playBufferNode();
      if (!started || seq !== playSeqRef.current) return;

      playingIdRef.current = id;
      setState((prev) => ({
        ...prev,
        playingId: id,
        loadingId: null,
        duration: bufferRef.current?.duration ?? prev.duration,
      }));
    },
    [
      emitTime,
      ensureAudioElement,
      ensureContextRunning,
      failLoad,
      getStreamUrl,
      loadTrackBuffer,
      playBufferNode,
      revokeObjectUrl,
      stopSource,
      useMediaElement,
    ],
  );

  const pause = useCallback(() => {
    playSeqRef.current += 1;
    playingIdRef.current = null;

    if (useMediaElement) {
      const audio = audioRef.current;
      if (!audio) {
        setState((prev) => (prev.playingId || prev.loadingId ? { ...prev, playingId: null, loadingId: null } : prev));
        return;
      }

      offsetRef.current = audio.currentTime;
      stopSource();
      const dur = Number.isFinite(audio.duration) ? audio.duration : timeSnapshotRef.current.duration;
      emitTime(offsetRef.current, dur, true);

      setState((prev) => ({
        ...prev,
        playingId: null,
        loadingId: null,
        currentTime: offsetRef.current,
      }));
      return;
    }

    const ctx = ctxRef.current;
    const buffer = bufferRef.current;
    if (!buffer || !sourceRef.current) {
      setState((prev) => (prev.playingId || prev.loadingId ? { ...prev, playingId: null, loadingId: null } : prev));
      return;
    }

    if (ctx && ctx.state !== "closed") {
      offsetRef.current = Math.min(buffer.duration, ctx.currentTime - startAtRef.current + offsetRef.current);
    }

    stopSource();
    clearTimer();
    emitTime(offsetRef.current, buffer.duration, true);

    setState((prev) => ({
      ...prev,
      playingId: null,
      loadingId: null,
      currentTime: offsetRef.current,
    }));
  }, [clearTimer, emitTime, stopSource, useMediaElement]);

  const toggle = useCallback(
    async (id: string) => {
      if (playingIdRef.current === id) {
        pause();
        return;
      }
      try {
        if (!useMediaElement) {
          await ensureContextRunning();
        }
        await play(id);
      } catch {
        /* erro registrado no state */
      }
    },
    [pause, play, ensureContextRunning, useMediaElement],
  );

  const seek = useCallback(
    async (ratio: number) => {
      const clamped = Math.max(0, Math.min(1, ratio));

      if (useMediaElement) {
        const audio = audioRef.current;
        if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;

        const target = clamped * audio.duration;
        offsetRef.current = target;
        audio.currentTime = target;
        emitTime(target, audio.duration, true);
        return;
      }

      const buffer = bufferRef.current;
      if (!buffer) return;

      offsetRef.current = clamped * buffer.duration;
      const wasPlaying = trackIdRef.current !== null && sourceRef.current !== null;

      stopSource();
      clearTimer();
      emitTime(offsetRef.current, buffer.duration, true);

      if (wasPlaying && trackIdRef.current) {
        await playBufferNode();
        playingIdRef.current = trackIdRef.current;
        setState((prev) => ({ ...prev, playingId: trackIdRef.current }));
      }
    },
    [clearTimer, emitTime, playBufferNode, stopSource, useMediaElement],
  );

  const setVolume = useCallback((value: number) => {
    const next = Math.min(1, Math.max(0, value));
    volumeRef.current = next;
    setVolumeState(next);
    if (audioRef.current) {
      audioRef.current.volume = next;
    }
    if (gainRef.current) {
      gainRef.current.gain.value = next;
    }
  }, []);

  useEffect(() => {
    return () => {
      playSeqRef.current += 1;
      stopSource();
      clearTimer();
      revokeObjectUrl();
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
      const ctx = ctxRef.current;
      if (ctx && ctx.state !== "closed") {
        void ctx.close();
      }
      ctxRef.current = null;
      gainRef.current = null;
    };
  }, [clearTimer, revokeObjectUrl, stopSource]);

  return {
    ...state,
    progress: state.duration > 0 ? (state.currentTime / state.duration) * 100 : 0,
    volume,
    toggle,
    play,
    pause,
    seek,
    setVolume,
    subscribeTime,
    getTimeSnapshot,
  };
}
