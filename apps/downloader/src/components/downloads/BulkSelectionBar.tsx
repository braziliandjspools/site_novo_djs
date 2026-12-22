import { CheckSquare, Pause, Play, RotateCcw, Square, Trash2, X } from "lucide-react";
import { Button } from "../ui/Button";
import { useLocale } from "../../i18n/LocaleContext";

type BulkSelectionBarProps = {
  selectedCount: number;
  visibleCount: number;
  allVisibleSelected: boolean;
  busy?: boolean;
  canPause?: boolean;
  canResume?: boolean;
  canCancel?: boolean;
  canRetry?: boolean;
  canDismiss?: boolean;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  onRetry: () => void;
  onDismiss: () => void;
};

export function BulkSelectionBar({
  selectedCount,
  visibleCount,
  allVisibleSelected,
  busy = false,
  canPause = false,
  canResume = false,
  canCancel = false,
  canRetry = false,
  canDismiss = false,
  onSelectAll,
  onClearSelection,
  onPause,
  onResume,
  onCancel,
  onRetry,
  onDismiss,
}: BulkSelectionBarProps) {
  const { t } = useLocale();

  if (visibleCount <= 0) return null;

  const hasSelection = selectedCount > 0;

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors ${
        hasSelection
          ? "border-[var(--accent-border)] bg-[var(--accent-soft)]"
          : "border-white/[0.06] bg-[var(--bg-chrome)]"
      }`}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={allVisibleSelected ? onClearSelection : onSelectAll}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[0.76rem] font-semibold text-zinc-200 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
        >
          {allVisibleSelected ? (
            <CheckSquare className="h-3.5 w-3.5 text-[var(--accent)]" />
          ) : (
            <Square className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          )}
          {allVisibleSelected ? t("jobsClearSelection") : t("jobsSelectAll")}
        </button>

        <span className="h-3.5 w-px bg-white/[0.08]" aria-hidden />

        <p className="font-mono-num text-[0.74rem] font-medium text-[var(--text-secondary)]">
          {hasSelection
            ? t("commonSelected", { count: selectedCount })
            : t("commonItems", { count: visibleCount })}
        </p>
      </div>

      {hasSelection && (
        <div className="flex flex-wrap items-center gap-1.5">
          {canPause && (
            <Button variant="secondary" size="sm" disabled={busy} onClick={onPause}>
              <Pause className="h-3.5 w-3.5" />
              {t("jobsActionPause")}
            </Button>
          )}
          {canResume && (
            <Button variant="secondary" size="sm" disabled={busy} onClick={onResume}>
              <Play className="h-3.5 w-3.5" />
              {t("jobsActionResume")}
            </Button>
          )}
          {canRetry && (
            <Button variant="secondary" size="sm" disabled={busy} onClick={onRetry}>
              <RotateCcw className="h-3.5 w-3.5" />
              {t("jobsActionRetry")}
            </Button>
          )}
          {canCancel && (
            <Button variant="ghost" size="sm" disabled={busy} onClick={onCancel}>
              <X className="h-3.5 w-3.5" />
              {t("jobsActionCancel")}
            </Button>
          )}
          {canDismiss && (
            <Button variant="danger" size="sm" disabled={busy} onClick={onDismiss}>
              <Trash2 className="h-3.5 w-3.5" />
              {t("jobsRemoveFromHistory")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
