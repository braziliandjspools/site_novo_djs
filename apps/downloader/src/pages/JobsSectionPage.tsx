import { HardDrive, Layers, Loader2, WifiOff, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useDownloadManager } from "../context/DownloadManagerContext";
import { Button } from "../components/ui/Button";
import { useToast } from "../components/ui/Toast";
import { EmptyQueueState } from "../components/downloads/EmptyQueueState";
import { QueueJobList } from "../components/downloads/QueueJobList";
import { DownloadFinderToolbar } from "../components/downloads/DownloadFinderToolbar";
import { BulkSelectionBar } from "../components/downloads/BulkSelectionBar";
import { useServerJobs } from "../hooks/useServerJobs";
import {
  estimateQueueBytes,
  formatDiskSize,
  jobKnownTotalBytes,
} from "../lib/download/disk-space-utils";
import {
  buildStressCatalogJobs,
  canBulkCancel,
  canBulkDismiss,
  canBulkPause,
  canBulkResume,
  canBulkRetry,
  filterFinderJobs,
  mergeDownloadCatalog,
  type DownloadFinderFilter,
} from "../lib/download/job-finder";
import { ZipTaskRow } from "../components/downloads/ZipTaskRow";
import { openDownloadDir } from "../lib/native/download";
import { openZipFile } from "../lib/native/zip";
import { useLocale, type MessageKey } from "../i18n/LocaleContext";
import type { DownloadJob } from "../lib/api/jobs";

export type JobSection = "downloads" | "queue";

const QUEUE_FILTERS: DownloadFinderFilter[] = ["all", "queued", "failed", "paused"];

const SECTION_COPY: Record<
  JobSection,
  {
    emptyKey: MessageKey;
    filter: (job: DownloadJob, activeJobIds: number[]) => boolean;
  }
> = {
  downloads: {
    emptyKey: "jobsNoneFound",
    filter: () => true,
  },
  queue: {
    emptyKey: "jobsNoneWaiting",
    filter: (job) => job.status === "PENDING" || job.status === "RECEIVED" || job.status === "FAILED",
  },
};

type JobsSectionPageProps = {
  section: JobSection;
};

function formatQueueLabel(queueBytes: number, jobs: DownloadJob[], unknownSizeLabel: string) {
  if (queueBytes > 0) return formatDiskSize(queueBytes);
  const eligible = jobs.filter(
    (job) =>
      job.status === "PENDING" ||
      job.status === "RECEIVED" ||
      job.status === "FAILED" ||
      job.status === "PAUSED" ||
      job.status === "DOWNLOADING",
  );
  if (eligible.length === 0) return "0 B";
  const anyKnown = eligible.some((job) => jobKnownTotalBytes(job) > 0);
  return anyKnown ? "0 B" : unknownSizeLabel;
}

function useStressCatalogEnabled() {
  return useMemo(() => {
    if (!import.meta.env.DEV || typeof window === "undefined") return false;
    try {
      return new URLSearchParams(window.location.search).get("stress") === "500";
    } catch {
      return false;
    }
  }, []);
}

export function JobsSectionPage({ section }: JobsSectionPageProps) {
  const { t } = useLocale();
  const { showToast } = useToast();
  const { device } = useAuth();
  const {
    jobs: managerJobs,
    connectionState,
    workerError,
    activeJobIds,
    maxConcurrency,
    jobMetrics,
    diskSpace,
    syncNow,
    pauseJob,
    resumeJob,
    cancelJob,
    retryJob,
    dismissJob,
    pauseJobs,
    resumeJobs,
    cancelJobs,
    cancelEntireQueueByUser,
    retryJobs,
    dismissJobs,
    downloadNow,
    moveJobToTop,
    moveJobUp,
    moveJobDown,
    moveJobToEnd,
    reorderQueue,
    zipTasks,
    cancelZipTask,
    dismissZipTask,
    retryZipTask,
  } = useDownloadManager();

  const isDownloads = section === "downloads";
  const isQueue = section === "queue";
  const stressEnabled = useStressCatalogEnabled();

  const { jobs: serverJobs, loading: serverLoading } = useServerJobs({
    limit: 500,
    pollMs: isDownloads ? 8000 : undefined,
    enabled: isDownloads,
  });

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [statusFilter, setStatusFilter] = useState<DownloadFinderFilter>("all");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [cancelAllBusy, setCancelAllBusy] = useState(false);

  const hasActiveFlow =
    activeJobIds.length > 0 ||
    managerJobs.some((job) =>
      ["PENDING", "RECEIVED", "DOWNLOADING", "PAUSED", "FAILED"].includes(job.status),
    ) ||
    zipTasks.some((task) => task.status === "queued" || task.status === "compressing");

  async function handleCancelAll() {
    if (cancelAllBusy || !hasActiveFlow) return;
    setCancelAllBusy(true);
    try {
      await cancelEntireQueueByUser();
      clearSelection();
      showToast(t("jobsCancelledByUser"), "warning");
    } catch (error) {
      showToast(error instanceof Error ? error.message : t("jobsActionCancel"), "error");
    } finally {
      setCancelAllBusy(false);
    }
  }

  const copy = SECTION_COPY[section];

  const catalog = useMemo(() => {
    if (isQueue) {
      return managerJobs.filter((job) => copy.filter(job, activeJobIds));
    }
    const merged = mergeDownloadCatalog(managerJobs, serverJobs);
    if (!stressEnabled) return merged;
    if (merged.length >= 500) return merged;
    return mergeDownloadCatalog(merged, buildStressCatalogJobs(500 - merged.length));
  }, [activeJobIds, copy, isQueue, managerJobs, serverJobs, stressEnabled]);

  const { visible: filteredJobs, counts } = useMemo(
    () => filterFinderJobs(catalog, { query: deferredQuery, filter: statusFilter }),
    [catalog, deferredQuery, statusFilter],
  );

  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const visible = new Set(filteredJobs.map((job) => job.id));
      let changed = false;
      const next = new Set<number>();
      for (const id of prev) {
        if (visible.has(id)) next.add(id);
        else changed = true;
      }
      return changed ? next : prev;
    });
  }, [filteredJobs]);

  const selectedJobs = useMemo(
    () => filteredJobs.filter((job) => selectedIds.has(job.id)),
    [filteredJobs, selectedIds],
  );

  const allVisibleSelected =
    filteredJobs.length > 0 && filteredJobs.every((job) => selectedIds.has(job.id));

  const isOffline = connectionState === "offline";

  const liveQueueBytes = useMemo(
    () => Math.max(diskSpace.queueBytes, estimateQueueBytes(managerJobs, device?.deviceId ?? "")),
    [device?.deviceId, diskSpace.queueBytes, managerJobs],
  );

  function toggleSelect(jobId: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(jobId)) next.delete(jobId);
      else next.add(jobId);
      return next;
    });
  }

  function selectAllVisible() {
    setSelectedIds(new Set(filteredJobs.map((job) => job.id)));
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  async function runBulk(action: () => void | Promise<void>) {
    setBulkBusy(true);
    try {
      await action();
      clearSelection();
      syncNow();
    } finally {
      setBulkBusy(false);
    }
  }

  const ids = () => selectedJobs.map((job) => job.id);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3.5">
      {/* Compact Telemetry & Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-[0.78rem] text-[var(--text-secondary)]">
          <span className="font-medium text-zinc-300">
            {filteredJobs.length === 0
              ? t(copy.emptyKey)
              : t("jobsSummary", {
                  count: filteredJobs.length,
                  active: activeJobIds.length,
                  max: maxConcurrency,
                })}
            {stressEnabled ? " · stress 500" : ""}
          </span>

          <span className="text-white/15" aria-hidden>
            ·
          </span>

          <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
            <Layers className="h-3.5 w-3.5" />
            <span>{t("jobsSectionQueue")}:</span>
            <strong className="font-mono-num text-[var(--accent)]">
              {formatQueueLabel(liveQueueBytes, managerJobs, t("jobsNoSizeInfo"))}
            </strong>
          </span>

          {isDownloads && diskSpace.availableBytes != null && (
            <>
              <span className="text-white/15" aria-hidden>
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                <HardDrive className="h-3.5 w-3.5" />
                <strong className="font-mono-num text-zinc-200">
                  {formatDiskSize(diskSpace.availableBytes)}
                </strong>
              </span>
            </>
          )}
        </div>

        {hasActiveFlow && (
          <Button
            variant="danger"
            size="sm"
            disabled={cancelAllBusy}
            onClick={() => void handleCancelAll()}
          >
            {cancelAllBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
            {t("jobsActionCancelAll")}
          </Button>
        )}
      </div>

      {/* Single-Row Search & Segmented Status Filters */}
      <DownloadFinderToolbar
        query={query}
        onQueryChange={setQuery}
        filter={statusFilter}
        onFilterChange={setStatusFilter}
        counts={counts}
        filters={isQueue ? QUEUE_FILTERS : undefined}
      />

      <BulkSelectionBar
        selectedCount={selectedIds.size}
        visibleCount={filteredJobs.length}
        allVisibleSelected={allVisibleSelected}
        busy={bulkBusy}
        canPause={selectedJobs.some(canBulkPause)}
        canResume={selectedJobs.some(canBulkResume)}
        canCancel={selectedJobs.some(canBulkCancel)}
        canRetry={selectedJobs.some(canBulkRetry)}
        canDismiss={selectedJobs.some(canBulkDismiss)}
        onSelectAll={selectAllVisible}
        onClearSelection={clearSelection}
        onPause={() =>
          void runBulk(() => {
            pauseJobs(
              ids().filter((id) => {
                const job = selectedJobs.find((item) => item.id === id);
                return job ? canBulkPause(job) : false;
              }),
            );
          })
        }
        onResume={() =>
          void runBulk(() => {
            resumeJobs(
              ids().filter((id) => {
                const job = selectedJobs.find((item) => item.id === id);
                return job ? canBulkResume(job) : false;
              }),
            );
          })
        }
        onCancel={() =>
          void runBulk(() => {
            cancelJobs(
              ids().filter((id) => {
                const job = selectedJobs.find((item) => item.id === id);
                return job ? canBulkCancel(job) : false;
              }),
            );
          })
        }
        onRetry={() =>
          void runBulk(() => {
            retryJobs(
              ids().filter((id) => {
                const job = selectedJobs.find((item) => item.id === id);
                return job ? canBulkRetry(job) : false;
              }),
            );
          })
        }
        onDismiss={() =>
          void runBulk(() => {
            dismissJobs(
              ids().filter((id) => {
                const job = selectedJobs.find((item) => item.id === id);
                return job ? canBulkDismiss(job) : false;
              }),
            );
          })
        }
      />

      {/* Contextual Alerts */}
      {isDownloads && diskSpace.insufficientSpace && !isOffline && (
        <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-[0.82rem] text-amber-200">
          {diskSpace.insufficientSpace}
        </p>
      )}

      {isOffline && (
        <p className="flex items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-[0.82rem] text-red-200">
          <WifiOff className="h-4 w-4 flex-shrink-0 text-red-400" />
          {t("commonOffline")}
        </p>
      )}

      {workerError && !isOffline && (
        <p className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-[0.82rem] text-red-300">
          {workerError}
        </p>
      )}

      {/* Active ZIP Compression Tasks */}
      {isDownloads && zipTasks.length > 0 && (
        <div className="space-y-2">
          <p className="text-eyebrow px-0.5 text-[var(--text-muted)]">{t("jobsZipSection")}</p>
          {zipTasks.map((task) => (
            <ZipTaskRow
              key={task.id}
              task={task}
              onCancel={() => cancelZipTask(task.id)}
              onDismiss={() => dismissZipTask(task.id)}
              onRetry={() => retryZipTask(task.id)}
              onOpenZip={
                task.zipPath
                  ? () => {
                      void openZipFile(task.zipPath!);
                    }
                  : undefined
              }
              onOpenFolder={() => {
                void openDownloadDir();
              }}
            />
          ))}
        </div>
      )}

      {/* Track List */}
      {isDownloads && serverLoading && catalog.length === 0 && zipTasks.length === 0 ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
        </div>
      ) : filteredJobs.length === 0 ? (
        isDownloads && activeJobIds.length > 0 && !deferredQuery && statusFilter === "all" ? (
          <p className="py-6 text-center text-sm text-[var(--text-muted)]">
            {t("jobsPreparingNext")}
          </p>
        ) : deferredQuery || statusFilter !== "all" ? (
          <p className="rounded-2xl border border-white/[0.06] bg-[var(--bg-surface)] px-4 py-10 text-center text-[0.82rem] text-[var(--text-muted)]">
            {t("jobsNoMatch")}
          </p>
        ) : zipTasks.length > 0 ? null : (
          <EmptyQueueState offline={isOffline} />
        )
      ) : (
        <QueueJobList
          jobs={filteredJobs}
          activeJobIds={activeJobIds}
          jobMetrics={jobMetrics}
          showQueueActions={isQueue || isDownloads}
          enableDragReorder={isQueue}
          selectable
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onPause={pauseJob}
          onResume={resumeJob}
          onCancel={cancelJob}
          onRetry={retryJob}
          onDismiss={dismissJob}
          onDownloadNow={downloadNow}
          onMoveToTop={moveJobToTop}
          onMoveUp={moveJobUp}
          onMoveDown={moveJobDown}
          onMoveToEnd={moveJobToEnd}
          onReorder={reorderQueue}
        />
      )}
    </div>
  );
}
