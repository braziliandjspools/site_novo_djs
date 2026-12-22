import { FolderOpen, Loader2, Search, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { useServerJobs } from "../hooks/useServerJobs";
import { Button } from "../components/ui/Button";
import { JobRow } from "../components/downloads/JobRow";
import { EmptyQueueState } from "../components/downloads/EmptyQueueState";
import { openDownloadDir } from "../lib/native/download";
import { useLocale } from "../i18n/LocaleContext";

export function CompletedPage() {
  const { t } = useLocale();
  const { jobs, loading, error } = useServerJobs({ status: "COMPLETED", limit: 500, pollMs: 5000 });
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const visibleJobs = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (job) =>
        job.fileName.toLowerCase().includes(q) ||
        (job.relativePath ?? "").toLowerCase().includes(q),
    );
  }, [deferredQuery, jobs]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3.5">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            aria-label={t("jobsFinderPlaceholder")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("jobsFinderPlaceholder")}
            className="studio-input h-9 w-full rounded-xl pl-9 pr-8 text-[0.82rem]"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t("commonClear")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-[var(--text-muted)] transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-num text-[0.78rem] text-[var(--text-secondary)]">
            {jobs.length === 0
              ? t("completedNoneRecent")
              : t("completedSummary", { count: visibleJobs.length })}
          </span>
          <Button variant="secondary" size="sm" onClick={() => void openDownloadDir()}>
            <FolderOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
            {t("completedOpenFolder")}
          </Button>
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-[0.82rem] text-red-300">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyQueueState offline={false} />
      ) : visibleJobs.length === 0 ? (
        <p className="rounded-2xl border border-white/[0.06] bg-[var(--bg-surface)] px-4 py-10 text-center text-[0.82rem] text-[var(--text-muted)]">
          {t("jobsNoMatch")}
        </p>
      ) : (
        <div className="space-y-1.5">
          {visibleJobs.map((job) => (
            <JobRow
              key={job.id}
              job={job}
              isActive={false}
              onOpenFolder={() => void openDownloadDir()}
            />
          ))}
        </div>
      )}
    </div>
  );
}
