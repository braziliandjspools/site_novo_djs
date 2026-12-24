"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  clearDownloaderQueue,
  fetchDownloaderSync,
  type DownloaderJobSummary,
  type DownloaderSyncState,
  type SendTarget,
} from "../lib/downloader-sync";
import { useMusicasSession } from "./MusicasSessionContext";

type DownloaderSyncContextValue = {
  loading: boolean;
  error: string | null;
  devices: DownloaderSyncState["devices"];
  totalQueueCount: number;
  jobsByFileId: Record<string, DownloaderJobSummary>;
  selectedTarget: SendTarget | null;
  setSelectedTarget: (target: SendTarget | null) => void;
  refresh: () => Promise<void>;
  clearQueue: () => Promise<number>;
  getJobForTrack: (fileId: string) => DownloaderJobSummary | undefined;
};

const DownloaderSyncContext = createContext<DownloaderSyncContextValue | null>(null);

const POLL_MS = 8000;

export function DownloaderSyncProvider({ children }: { children: React.ReactNode }) {
  const { authenticated, hasVip } = useMusicasSession();
  const enabled = authenticated && hasVip;
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [sync, setSync] = useState<DownloaderSyncState>({
    devices: [],
    totalQueueCount: 0,
    jobsByFileId: {},
  });
  const [selectedTarget, setSelectedTarget] = useState<SendTarget | null>(null);
  const lastSyncSigRef = useRef("");

  const refresh = useCallback(async () => {
    if (!enabled) return;
    try {
      const next = await fetchDownloaderSync();
      const sig = JSON.stringify(next);
      if (sig !== lastSyncSigRef.current) {
        lastSyncSigRef.current = sig;
        setSync(next);
      }
      setError((prev) => (prev === null ? prev : null));
      setSelectedTarget((current) => {
        if (current && current !== "all") {
          const stillExists = next.devices.some((device) => device.deviceId === current);
          if (stillExists) {
            const online = next.devices.filter((device) => device.isOnline);
            if (online.length === 1) return null;
            return current;
          }
        }
        const online = next.devices.filter((device) => device.isOnline);
        if (online.length === 1) return null;
        if (online.length > 1) return current === "all" || current ? current : "all";
        return null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao sincronizar.");
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  const clearQueue = useCallback(async () => {
    if (!enabled) return 0;
    const cleared = await clearDownloaderQueue();
    await refresh();
    return cleared;
  }, [enabled, refresh]);

  useEffect(() => {
    if (!enabled) {
      lastSyncSigRef.current = "";
      setSync({ devices: [], totalQueueCount: 0, jobsByFileId: {} });
      setLoading(false);
      setSelectedTarget(null);
      return;
    }

    setLoading(true);
    void refresh();
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void refresh();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [enabled, refresh]);

  const value = useMemo<DownloaderSyncContextValue>(
    () => ({
      loading,
      error,
      devices: sync.devices,
      totalQueueCount: sync.totalQueueCount,
      jobsByFileId: sync.jobsByFileId,
      selectedTarget,
      setSelectedTarget,
      refresh,
      clearQueue,
      getJobForTrack: (fileId) => sync.jobsByFileId[fileId],
    }),
    [loading, error, refresh, clearQueue, selectedTarget, sync],
  );

  return <DownloaderSyncContext.Provider value={value}>{children}</DownloaderSyncContext.Provider>;
}

export function useDownloaderSync() {
  return useContext(DownloaderSyncContext);
}
