import { Loader2 } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { JobRow } from "../components/downloads/JobRow";
import { DownloadFinderToolbar } from "../components/downloads/DownloadFinderToolbar";
import { BulkSelectionBar } from "../components/downloads/BulkSelectionBar";
import { useServerJobs } from "../hooks/useServerJobs";
import { createJob, retryJob } from "../lib/api/jobs";
import { openDownloadDir } from "../lib/native/download";
import { useAuth } from "../context/AuthContext";
import { useDownloadManager } from "../context/DownloadManagerContext";
import {
  canBulkDismiss,
  canBulkRetry,
  filterFinderJobs,
  type DownloadFinderFilter,
} from "../lib/download/job-finder";
import { useLocale } from "../i18n/LocaleContext";

const HISTORY_FILTERS: DownloadFinderFilter[] = ["all", "completed", "failed"];

export function HistoryPage() {
  const { t } = useLocale();
  const { sessionToken } = useAuth();
  const {
    syncNow,
    dismissJob: dismissQueueJob,
    retryJob: retryQueueJob,
    dismissJobs,
    retryJobs,
  } = useDownloadManager();
  const { jobs, loading, error, refresh } = useServerJobs({ limit: 500, pollMs: 3000 });
  const [busyId, setBusyId] = useState<number | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [statusFilter, setStatusFilter] = useState<DownloadFinderFilter>("all");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());

  const historyJobs = useMemo(
    () => jobs.filter((job) => job.status === "COMPLETED" || job.status === "FAILED"),
    [jobs],
  );

  const { visible: filteredJobs, counts } = useMemo(
    () => filterFinderJobs(historyJobs, { query: deferredQuery, filter: statusFilter }),
    [deferredQuery, historyJobs, statusFilter],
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

  async function handleOpenFolder() {
    await openDownloadDir();
  }

  async function handleRedownload(jobId: number) {
    const job = historyJobs.find((item) => item.id === jobId);
    if (!job || !sessionToken) return;

    setBusyId(jobId);
    try {
      if (job.status === "FAILED") {
        await retryJob(sessionToken, job.id);
        retryQueueJob(job.id);
      } else {
        await createJob(sessionToken, {
          fileId: job.fileId,
          fileName: job.fileName,
          relativePath: job.relativePath,
          targetDeviceId: job.targetDeviceId,
          provider: job.provider,
        });
      }
      syncNow();
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDismiss(jobId: number) {
    if (!sessionToken) return;
    setBusyId(jobId);
    try {
      const job = historyJobs.find((item) => item.id === jobId);
      if (job?.status === "FAILED") {
        dismissQueueJob(jobId);
      } else {
        dismissJobs([jobId]);
      }
      await refresh();
    } finally {
      setBusyId(null);
    }
  }

  function toggleSelect(jobId: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(jobId)) next.delete(jobId);
      else next.add(jobId);
      return next;
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3.5">
      <DownloadFinderToolbar
        query={query}
        onQueryChange={setQuery}
        filter={statusFilter}
        onFilterChange={setStatusFilter}
        counts={counts}
        filters={HISTORY_FILTERS}
      />

      <BulkSelectionBar
        selectedCount={selectedIds.size}
        visibleCount={filteredJobs.length}
        allVisibleSelected={allVisibleSelected}
        busy={bulkBusy}
        canPause={false}
        canResume={false}
        canCancel={false}
        canRetry={selectedJobs.some(canBulkRetry)}
        canDismiss={selectedJobs.some(canBulkDismiss)}
        onSelectAll={() => setSelectedIds(new Set(filteredJobs.map((job) => job.id)))}
        onClearSelection={() => setSelectedIds(new Set())}
        onPause={() => undefined}
        onResume={() => undefined}
        onCancel={() => undefined}
        onRetry={() => {
          void (async () => {
            setBulkBusy(true);
            try {
              const ids = selectedJobs.filter(canBulkRetry).map((job) => job.id);
              retryJobs(ids);
              setSelectedIds(new Set());
              syncNow();
              await refresh();
            } finally {
              setBulkBusy(false);
            }
          })();
        }}
        onDismiss={() => {
          void (async () => {
            setBulkBusy(true);
            try {
              const ids = selectedJobs.filter(canBulkDismiss).map((job) => job.id);
              dismissJobs(ids);
              setSelectedIds(new Set());
              await refresh();
            } finally {
              setBulkBusy(false);
            }
          })();
        }}
      />

      {error && (
        <p className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-[0.82rem] text-red-300">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
        </div>
      ) : filteredJobs.length === 0 ? (
        <p className="rounded-2xl border border-white/[0.06] bg-[var(--bg-surface)] px-4 py-12 text-center text-[0.82rem] text-[var(--text-muted)]">
          {historyJobs.length === 0 ? t("historyEmptyList") : t("jobsNoMatch")}
        </p>
      ) : (
        <div className="space-y-1.5">
          {filteredJobs.map((job) => (
            <JobRow
              key={job.id}
              job={job}
              isActive={false}
              busy={busyId === job.id}
              selectable
              selected={selectedIds.has(job.id)}
              onToggleSelect={() => toggleSelect(job.id)}
              onOpenFolder={() => void handleOpenFolder()}
              onRedownload={() => void handleRedownload(job.id)}
              onDismiss={() => void handleDismiss(job.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
