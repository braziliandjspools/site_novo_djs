import { FolderOpen, HardDrive, Layers, RefreshCw } from "lucide-react";
import { useMemo } from "react";
import { useDownloadManager } from "../../context/DownloadManagerContext";
import { useLocale } from "../../i18n/LocaleContext";
import type { DeviceInfo } from "../../context/AuthContext";
import { estimateQueueBytes, formatDiskSize } from "../../lib/download/disk-space-utils";
import { formatSpeed } from "../../lib/download/progress-tracker";
import { openDownloadDir } from "../../lib/native/download";
import type { AppRoute } from "./Sidebar";

type StatusFooterBarProps = {
  device: DeviceInfo;
  onNavigate: (route: AppRoute) => void;
  onSync: () => void;
  syncing: boolean;
};

export function StatusFooterBar({ device, onNavigate, onSync, syncing }: StatusFooterBarProps) {
  const { t } = useLocale();
  const { jobs, connectionState, activeJobIds, maxConcurrency, jobMetrics, diskSpace } =
    useDownloadManager();

  const speed = useMemo(
    () => activeJobIds.reduce((sum, id) => sum + (jobMetrics[id]?.speedBytesPerSec ?? 0), 0),
    [activeJobIds, jobMetrics],
  );

  const liveQueueBytes = useMemo(
    () => Math.max(diskSpace.queueBytes, estimateQueueBytes(jobs, device.deviceId)),
    [device.deviceId, diskSpace.queueBytes, jobs],
  );

  const isOffline = connectionState === "offline";
  const isConnecting = connectionState === "connecting";
  const isDownloading = activeJobIds.length > 0;

  return (
    <footer className="flex h-10 flex-shrink-0 items-center justify-between gap-4 border-t border-white/[0.06] bg-[var(--bg-chrome)] px-5 text-[0.75rem] text-[var(--text-secondary)]">
      {/* Left: Connection + Device */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onSync}
          disabled={syncing}
          title={t("homeSync")}
          className="inline-flex min-w-0 items-center gap-2 rounded-md px-1.5 py-1 transition-colors hover:bg-white/[0.05] hover:text-white disabled:opacity-60"
        >
          <span
            className={`h-2 w-2 flex-shrink-0 rounded-full ${
              isOffline
                ? "bg-red-400"
                : isConnecting
                  ? "animate-soft-pulse bg-amber-400"
                  : "bg-[var(--accent)]"
            }`}
            aria-hidden
          />
          <span
            className={`font-semibold ${
              isOffline
                ? "text-red-300"
                : isConnecting
                  ? "text-amber-300"
                  : "text-zinc-200"
            }`}
          >
            {isOffline
              ? t("connectionNoConnection")
              : isConnecting
                ? t("connectionConnecting")
                : t("connectionConnected")}
          </span>
          <span className="hidden truncate text-[var(--text-muted)] md:inline">
            · {device.deviceName}
          </span>
          {syncing && <RefreshCw className="h-3 w-3 animate-spin text-[var(--accent)]" />}
        </button>

        <span className="h-3.5 w-px bg-white/[0.08]" aria-hidden />

        {/* Active transfers & live speed */}
        <button
          type="button"
          onClick={() => onNavigate("downloads")}
          className="inline-flex items-center gap-2.5 rounded-md px-1.5 py-1 transition-colors hover:bg-white/[0.05] hover:text-white"
        >
          <span
            className={isDownloading ? "studio-signal is-active" : "studio-signal"}
            aria-hidden
          >
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="font-medium text-zinc-300">
            {isDownloading
              ? t("footerActiveSlots", { active: activeJobIds.length, max: maxConcurrency })
              : t("footerIdle")}
          </span>
          <span
            className={`font-mono-num font-semibold ${
              speed > 0 ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
            }`}
          >
            {formatSpeed(speed)}
          </span>
        </button>
      </div>

      {/* Right: Queue size + Disk space + Open folder */}
      <div className="flex flex-shrink-0 items-center gap-3">
        {liveQueueBytes > 0 && (
          <button
            type="button"
            onClick={() => onNavigate("queue")}
            className="hidden items-center gap-1.5 rounded-md px-1.5 py-1 text-[var(--text-secondary)] transition-colors hover:bg-white/[0.05] hover:text-white lg:inline-flex"
            title={t("jobsQueueEstimated")}
          >
            <Layers className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span className="font-mono-num text-zinc-300">{formatDiskSize(liveQueueBytes)}</span>
          </button>
        )}

        {diskSpace.availableBytes != null && (
          <div
            className={`hidden items-center gap-1.5 sm:inline-flex ${
              diskSpace.insufficientSpace ? "text-amber-300" : "text-[var(--text-secondary)]"
            }`}
            title={t("jobsDiskAvailable")}
          >
            <HardDrive className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span className="font-mono-num">
              {t("footerFreeSpace", { size: formatDiskSize(diskSpace.availableBytes) })}
            </span>
          </div>
        )}

        <span className="hidden h-3.5 w-px bg-white/[0.08] sm:block" aria-hidden />

        <button
          type="button"
          onClick={() => void openDownloadDir()}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
          title={t("settingsOpenFolder")}
        >
          <FolderOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span className="hidden md:inline">{t("jobsActionOpenFolder")}</span>
        </button>
      </div>
    </footer>
  );
}
