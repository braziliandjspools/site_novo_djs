import { Archive, CheckCircle2, FolderOpen, Loader2, RotateCcw, X, XCircle } from "lucide-react";
import type { ZipTask } from "../../lib/download/zip-coordinator";
import { Button } from "../ui/Button";
import { useLocale, type MessageKey } from "../../i18n/LocaleContext";

type ZipTaskRowProps = {
  task: ZipTask;
  onCancel?: () => void;
  onDismiss?: () => void;
  onRetry?: () => void;
  onOpenZip?: () => void;
  onOpenFolder?: () => void;
};

function statusLabelKey(task: ZipTask): MessageKey | null {
  switch (task.status) {
    case "queued":
      return "jobsFilterQueued";
    case "compressing":
      return "zipStatusRunning";
    case "completed":
      return "jobsStatusCompleted";
    case "failed":
      return "jobsStatusFailed";
    case "cancelled":
      return "zipStatusCancelled";
    default:
      return null;
  }
}

export function ZipTaskRow({
  task,
  onCancel,
  onDismiss,
  onRetry,
  onOpenZip,
  onOpenFolder,
}: ZipTaskRowProps) {
  const { t } = useLocale();
  const active = task.status === "compressing" || task.status === "queued";
  const progress = Math.min(100, Math.max(0, task.progress || 0));
  const statusKey = statusLabelKey(task);

  return (
    <article className="rounded-xl border border-white/[0.07] bg-[var(--bg-surface)] px-3.5 py-3">
      <div className="flex items-start gap-3">
        <div
          className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${
            active || task.status === "completed"
              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
              : task.status === "failed"
                ? "bg-red-500/10 text-red-400"
                : "bg-white/[0.05] text-[var(--text-muted)]"
          }`}
        >
          {active ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : task.status === "completed" ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : task.status === "failed" ? (
            <XCircle className="h-4 w-4" />
          ) : (
            <Archive className="h-4 w-4" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <p className="truncate text-[0.86rem] font-bold text-white">{task.name}.zip</p>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[0.64rem] font-bold uppercase tracking-[0.06em] ${
                  task.status === "completed" || active
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : task.status === "failed"
                      ? "bg-red-500/15 text-red-300"
                      : "bg-white/[0.06] text-[var(--text-secondary)]"
                }`}
              >
                {statusKey ? t(statusKey) : task.status}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {active && onCancel && (
                <Button variant="ghost" size="sm" onClick={onCancel}>
                  <X className="h-3.5 w-3.5" />
                  {t("jobsActionCancel")}
                </Button>
              )}
              {task.status === "completed" && onOpenZip && (
                <Button variant="secondary" size="sm" onClick={onOpenZip}>
                  <Archive className="h-3.5 w-3.5" />
                  {t("zipOpenZip")}
                </Button>
              )}
              {task.status === "completed" && onOpenFolder && (
                <Button variant="ghost" size="sm" onClick={onOpenFolder}>
                  <FolderOpen className="h-3.5 w-3.5" />
                  {t("jobsActionOpenFolder")}
                </Button>
              )}
              {task.status === "failed" && onRetry && (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t("jobsActionRetry")}
                </Button>
              )}
              {(task.status === "failed" || task.status === "cancelled" || task.status === "completed") &&
                onDismiss && (
                  <Button variant="ghost" size="sm" onClick={onDismiss}>
                    <X className="h-3.5 w-3.5" />
                    {t("zipHide")}
                  </Button>
                )}
            </div>
          </div>

          {(active || task.message) && (
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {active ? task.message || t("zipCompressingFiles") : task.message}
            </p>
          )}

          {active && (
            <div className="mt-2.5 space-y-1.5">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300 ease-out"
                  style={{ width: `${Math.max(progress, 2)}%` }}
                />
              </div>
              <div className="font-mono-num flex items-center justify-between gap-2 text-[0.7rem] text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--accent)]">
                  {progress > 0 ? `${progress}%` : t("zipCompressingFiles")}
                </span>
                {task.total > 0 && (
                  <span>{t("zipFilesProgress", { done: task.done, total: task.total })}</span>
                )}
              </div>
            </div>
          )}

          {task.status === "failed" && task.error && (
            <p className="mt-1.5 text-xs text-red-300">{task.error}</p>
          )}
        </div>
      </div>
    </article>
  );
}
