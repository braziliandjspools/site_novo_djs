import { Search, X } from "lucide-react";
import type { DownloadFinderCounts, DownloadFinderFilter } from "../../lib/download/job-finder";
import {
  FINDER_FILTER_LABEL_KEYS,
  FINDER_FILTER_ORDER,
} from "../../lib/download/job-finder";
import { useLocale } from "../../i18n/LocaleContext";

type DownloadFinderToolbarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  filter: DownloadFinderFilter;
  onFilterChange: (filter: DownloadFinderFilter) => void;
  counts: DownloadFinderCounts;
  filters?: DownloadFinderFilter[];
  hideSearch?: boolean;
};

export function DownloadFinderToolbar({
  query,
  onQueryChange,
  filter,
  onFilterChange,
  counts,
  filters = FINDER_FILTER_ORDER,
  hideSearch = false,
}: DownloadFinderToolbarProps) {
  const { t } = useLocale();

  return (
    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
      {!hideSearch && (
        <div className="relative min-w-0 flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            aria-label={t("jobsFinderPlaceholder")}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={t("jobsFinderPlaceholder")}
            className="studio-input h-9 w-full rounded-xl pl-9 pr-8 text-[0.82rem]"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label={t("commonClear")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[var(--text-muted)] transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.06] bg-[var(--bg-chrome)] p-1">
        {filters.map((key) => {
          const active = filter === key;
          const count = counts[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => onFilterChange(key)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[0.74rem] font-semibold transition-colors ${
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent-border)]"
                  : "text-[var(--text-secondary)] hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <span>{t(FINDER_FILTER_LABEL_KEYS[key])}</span>
              <span
                className={`font-mono-num text-[0.68rem] ${
                  active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
