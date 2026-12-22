import { memo, type DragEvent } from "react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  CheckCircle2,
  Clock,
  Download,
  FolderOpen,
  GripVertical,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import type { DownloadJob } from "../../lib/api/jobs";
import type { JobProgressMetrics } from "../../lib/download/types";
import { formatBytes, formatEta, formatSpeed } from "../../lib/download/progress-tracker";
import { extractJobOrgMeta } from "../../lib/download/job-organization";
import { useLocale, type MessageKey } from "../../i18n/LocaleContext";

type JobRowProps = {
  job: DownloadJob;
  isActive: boolean;
  metrics?: JobProgressMetrics;
  showQueueActions?: boolean;
  selectable?: boolean;
  selected?: boolean;
  busy?: boolean;
  onToggleSelect?: () => void;
  draggable?: boolean;
  onDragStart?: (event: DragEvent) => void;
  onDragOver?: (event: DragEvent) => void;
  onDrop?: (event: DragEvent) => void;
  onDragEnd?: () => void;
  onDownloadNow?: () => void;
  onMoveToTop?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onMoveToEnd?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onCancel?: () => void;
  onRetry?: () => void;
  onDismiss?: () => void;
  onOpenFolder?: () => void;
  onRedownload?: () => void;
};

function statusLabelKey(status: string): MessageKey | null {
  switch (status) {
    case "PENDING":
    case "RECEIVED":
      return "jobsFilterQueued";
    case "DOWNLOADING":
      return "jobsStatusDownloading";
    case "PAUSED":
      return "jobsStatusPaused";
    case "COMPLETED":
      return "jobsStatusCompleted";
    case "FAILED":
      return "jobsStatusFailed";
    default:
      return null;
  }
}

function StatusIcon({ status, isActive }: { status: string; isActive: boolean }) {
  if (isActive || status === "DOWNLOADING") {
    return <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />;
  }
  if (status === "COMPLETED") {
    return <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" />;
  }
  if (status === "FAILED") {
    return <XCircle className="h-4 w-4 text-red-400" />;
  }
  if (status === "PAUSED") {
    return <Pause className="h-4 w-4 text-amber-400" />;
  }
  if (status === "PENDING" || status === "RECEIVED") {
    return <Clock className="h-4 w-4 text-[var(--text-muted)]" />;
  }
  return <Download className="h-4 w-4 text-[var(--text-muted)]" />;
}

const iconBtnClass =
  "inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[var(--text-secondary)] transition-colors hover:border-white/[0.08] hover:bg-white/[0.07] hover:text-white disabled:opacity-45";

const pillBtnClass =
  "inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 text-[0.72rem] font-semibold text-zinc-200 transition-colors hover:border-white/[0.18] hover:bg-white/[0.08] hover:text-white disabled:opacity-45";

export const JobRow = memo(
  function JobRow({
    job,
    isActive,
    metrics,
    showQueueActions = false,
    selectable = false,
    selected = false,
    busy = false,
    onToggleSelect,
    draggable = false,
    onDragStart,
    onDragOver,
    onDrop,
    onDragEnd,
    onDownloadNow,
    onMoveToTop,
    onMoveUp,
    onMoveDown,
    onMoveToEnd,
    onPause,
    onResume,
    onCancel,
    onRetry,
    onDismiss,
    onOpenFolder,
    onRedownload,
  }: JobRowProps) {
    const { t } = useLocale();
    const waiting = job.status === "PENDING" || job.status === "RECEIVED";
    const downloading = job.status === "DOWNLOADING" || isActive;
    const paused = job.status === "PAUSED";
    const failed = job.status === "FAILED";
    const completed = job.status === "COMPLETED";
    const progress = Math.min(100, Math.max(0, Number(job.progress) || 0));
    const indeterminate = downloading && progress <= 0;
    const canReorder = showQueueActions && !downloading && (waiting || paused || failed);
    const statusKey = statusLabelKey(job.status);
    const cleanPath = job.relativePath ? job.relativePath.replace(/^__BRS_TREE__\//, "") : "";
    const org = extractJobOrgMeta(job);
    const orgChips = [org.genre, org.pool, org.editType]
      .filter((value, index, list): value is string => Boolean(value) && list.indexOf(value) === index)
      .slice(0, 3);

    return (
      <article
        className={`group relative rounded-xl border transition-colors ${
          selected
            ? "border-[var(--accent-border)] bg-[var(--accent-soft)]"
            : downloading
              ? "border-[var(--accent-border)] bg-[var(--bg-surface)]"
              : failed
                ? "border-red-500/20 bg-[var(--bg-surface)] hover:border-red-500/35"
                : "border-white/[0.06] bg-[var(--bg-surface)] hover:border-white/[0.12] hover:bg-[var(--bg-elevated)]/70"
        }`}
        draggable={draggable && canReorder}
        onDragStart={draggable && canReorder ? onDragStart : undefined}
        onDragOver={draggable ? onDragOver : undefined}
        onDrop={draggable ? onDrop : undefined}
        onDragEnd={draggable ? onDragEnd : undefined}
      >
        <div className="flex items-start gap-3 px-3.5 py-3">
          {/* Left Controls: Checkbox + Drag Handle + Status Icon */}
          <div className="mt-0.5 flex flex-shrink-0 items-center gap-2">
            {selectable && (
              <label className="flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => onToggleSelect?.()}
                  className="h-3.5 w-3.5 rounded border-white/20 bg-black/50 accent-[var(--accent)]"
                  aria-label={t("jobsSelectAria", { name: job.fileName })}
                />
              </label>
            )}

            {draggable && canReorder && (
              <span
                className="cursor-grab text-[var(--text-muted)] transition-colors hover:text-zinc-300 active:cursor-grabbing"
                title={t("jobsDragToReorder")}
                aria-hidden
              >
                <GripVertical className="h-3.5 w-3.5" />
              </span>
            )}

            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                downloading || completed
                  ? "bg-[var(--accent-soft)]"
                  : failed
                    ? "bg-red-500/10"
                    : paused
                      ? "bg-amber-500/10"
                      : "bg-white/[0.04]"
              }`}
            >
              <StatusIcon status={job.status} isActive={isActive} />
            </div>
          </div>

          {/* Main Info Column */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <p
                  className="truncate text-[0.86rem] font-bold tracking-[-0.01em] text-white"
                  title={job.fileName}
                >
                  {job.fileName}
                </p>
                <span
                  className={`flex-shrink-0 rounded-md px-1.5 py-0.5 text-[0.64rem] font-bold uppercase tracking-[0.06em] ${
                    completed
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : failed
                        ? "bg-red-500/15 text-red-300"
                        : paused
                          ? "bg-amber-500/15 text-amber-300"
                          : downloading
                            ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "bg-white/[0.06] text-[var(--text-secondary)]"
                  }`}
                >
                  {statusKey ? t(statusKey) : job.status}
                </span>
              </div>

              {/* Right Action Cluster */}
              <div className="flex flex-shrink-0 flex-wrap items-center gap-1">
                {canReorder && onDownloadNow && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onDownloadNow}
                    className={`${pillBtnClass} hover:!border-[var(--accent-border)] hover:!bg-[var(--accent-soft)] hover:!text-[var(--accent)]`}
                    title={t("jobsActionDownloadNow")}
                  >
                    <Zap className="h-3 w-3" />
                    <span className="hidden sm:inline">{t("jobsActionDownloadNow")}</span>
                  </button>
                )}

                {canReorder && onMoveToTop && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onMoveToTop}
                    className={iconBtnClass}
                    title={t("jobsActionMoveTop")}
                    aria-label={t("jobsActionMoveTop")}
                  >
                    <ArrowUpToLine className="h-3.5 w-3.5" />
                  </button>
                )}
                {canReorder && onMoveUp && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onMoveUp}
                    className={iconBtnClass}
                    title={t("jobsActionMoveUp")}
                    aria-label={t("jobsActionMoveUp")}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                )}
                {canReorder && onMoveDown && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onMoveDown}
                    className={iconBtnClass}
                    title={t("jobsActionMoveDown")}
                    aria-label={t("jobsActionMoveDown")}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                )}
                {canReorder && onMoveToEnd && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onMoveToEnd}
                    className={iconBtnClass}
                    title={t("jobsActionMoveBottom")}
                    aria-label={t("jobsActionMoveBottom")}
                  >
                    <ArrowDownToLine className="h-3.5 w-3.5" />
                  </button>
                )}

                {downloading && onPause && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onPause}
                    className={pillBtnClass}
                    title={t("jobsActionPause")}
                  >
                    <Pause className="h-3 w-3" />
                    <span className="hidden sm:inline">{t("jobsActionPause")}</span>
                  </button>
                )}

                {paused && onResume && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onResume}
                    className={`${pillBtnClass} !border-[var(--accent-border)] !bg-[var(--accent-soft)] !text-[var(--accent)]`}
                    title={t("jobsActionResume")}
                  >
                    <Play className="h-3 w-3" />
                    <span className="hidden sm:inline">{t("jobsActionResume")}</span>
                  </button>
                )}

                {onOpenFolder && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onOpenFolder}
                    className={iconBtnClass}
                    title={t("jobsActionOpenFolder")}
                    aria-label={t("jobsActionOpenFolder")}
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                  </button>
                )}

                {onRedownload && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onRedownload}
                    className={pillBtnClass}
                    title={t("historyRetry")}
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span className="hidden sm:inline">{t("historyRetry")}</span>
                  </button>
                )}

                {!onRedownload && failed && onRetry && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onRetry}
                    className={pillBtnClass}
                    title={t("jobsActionRetry")}
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span className="hidden sm:inline">{t("jobsActionRetry")}</span>
                  </button>
                )}

                {!failed && !completed && onCancel && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onCancel}
                    className={`${iconBtnClass} hover:!border-red-500/25 hover:!bg-red-500/10 hover:!text-red-300`}
                    title={t("jobsActionCancel")}
                    aria-label={t("jobsActionCancel")}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                {(failed || completed) && onDismiss && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onDismiss}
                    className={`${iconBtnClass} hover:!border-red-500/25 hover:!bg-red-500/10 hover:!text-red-300`}
                    title={completed ? t("jobsRemoveFromHistory") : t("jobsRemoveFromQueue")}
                    aria-label={completed ? t("jobsRemoveFromHistory") : t("jobsRemoveFromQueue")}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Secondary Meta Line: Folder Path + Chips */}
            {(cleanPath || orgChips.length > 0) && (
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.72rem] text-[var(--text-muted)]">
                {cleanPath && <span className="truncate max-w-full">{cleanPath}</span>}
                {orgChips.map((chip) => (
                  <span
                    key={chip}
                    className="rounded bg-white/[0.045] px-1.5 py-0.5 text-[0.65rem] font-medium text-[var(--text-secondary)]"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            )}

            {/* Single Integrated Progress + Monospace Telemetry */}
            {(downloading || paused) && (
              <div className="mt-2.5 space-y-1.5">
                <div
                  className={`h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08] ${
                    indeterminate ? "progress-indeterminate" : ""
                  }`}
                >
                  {!indeterminate && (
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ease-out ${
                        paused ? "bg-amber-400" : "bg-[var(--accent)]"
                      }`}
                      style={{ width: `${Math.max(progress, paused ? 0 : 2)}%` }}
                    />
                  )}
                </div>
                <div className="font-mono-num flex flex-wrap items-center justify-between gap-2 text-[0.7rem] text-[var(--text-secondary)]">
                  <div className="flex items-center gap-2.5">
                    <span className={paused ? "font-semibold text-amber-300" : "font-semibold text-[var(--accent)]"}>
                      {indeterminate ? t("jobsStarting") : `${progress}%`}
                    </span>
                    <span>
                      {formatBytes(job.downloadedBytes)}
                      {job.totalBytes ? ` / ${formatBytes(job.totalBytes)}` : ""}
                    </span>
                  </div>
                  {downloading && metrics && !indeterminate && (
                    <div className="flex items-center gap-2.5 text-[var(--text-muted)]">
                      <span className="text-zinc-300">{formatSpeed(metrics.speedBytesPerSec)}</span>
                      <span>{formatEta(metrics.etaSeconds)}</span>
                    </div>
                  )}
                  {paused && <span className="text-amber-300/90">{t("jobsPausedNotice")}</span>}
                </div>
              </div>
            )}

            {/* Failure reason */}
            {failed && job.error && (
              <p className="mt-1.5 text-[0.74rem] leading-snug text-red-300/90">{job.error}</p>
            )}
          </div>
        </div>
      </article>
    );
  },
  (prev, next) => {
    return (
      prev.job.id === next.job.id &&
      prev.job.status === next.job.status &&
      prev.job.progress === next.job.progress &&
      prev.job.downloadedBytes === next.job.downloadedBytes &&
      prev.job.totalBytes === next.job.totalBytes &&
      prev.job.error === next.job.error &&
      prev.job.fileName === next.job.fileName &&
      prev.job.relativePath === next.job.relativePath &&
      prev.isActive === next.isActive &&
      prev.busy === next.busy &&
      prev.showQueueActions === next.showQueueActions &&
      prev.selectable === next.selectable &&
      prev.selected === next.selected &&
      prev.draggable === next.draggable &&
      prev.metrics?.speedBytesPerSec === next.metrics?.speedBytesPerSec &&
      prev.metrics?.etaSeconds === next.metrics?.etaSeconds
    );
  },
);
