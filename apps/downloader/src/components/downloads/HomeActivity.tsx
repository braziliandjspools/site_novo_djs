import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useDownloadManager } from "../../context/DownloadManagerContext";
import { useLocale } from "../../i18n/LocaleContext";
import { filterFinderJobs, type DownloadFinderFilter } from "../../lib/download/job-finder";
import { DownloadFinderToolbar } from "./DownloadFinderToolbar";
import { JobRow } from "./JobRow";
import type { AppRoute } from "../layout/Sidebar";

type HomeActivityProps = {
  onNavigate?: (route: AppRoute) => void;
};

const HOME_FILTERS: DownloadFinderFilter[] = ["all", "downloading", "queued", "failed"];

export function HomeActivity({ onNavigate }: HomeActivityProps) {
  const { t } = useLocale();
  const { jobs, activeJobIds, jobMetrics, pauseJob, resumeJob, retryJob, cancelJob } =
    useDownloadManager();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<DownloadFinderFilter>("all");
  const [expanded, setExpanded] = useState(false);

  const result = useMemo(() => filterFinderJobs(jobs, { query, filter }), [jobs, query, filter]);

  const ordered = useMemo(
    () =>
      [...result.visible].sort((a, b) => {
        const active = Number(activeJobIds.includes(b.id)) - Number(activeJobIds.includes(a.id));
        return active || (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0);
      }),
    [result.visible, activeJobIds],
  );

  const visible = ordered.slice(0, expanded ? 20 : 6);

  return (
    <section className="studio-card flex flex-col rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-eyebrow text-[var(--accent)]">{t("homeRecentActivity")}</p>
          <h2 className="font-display mt-0.5 text-[0.98rem] font-bold text-white">
            {t("homeRecentTitle")}
          </h2>
        </div>

        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate("downloads")}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[0.76rem] font-semibold text-[var(--text-secondary)] transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            {t("homeViewFullQueue")}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <DownloadFinderToolbar
        query={query}
        onQueryChange={setQuery}
        filter={filter}
        onFilterChange={setFilter}
        counts={result.counts}
        filters={HOME_FILTERS}
        hideSearch={jobs.length < 6}
      />

      <div className="mt-3.5 space-y-1.5">
        {visible.map((job) => (
          <JobRow
            key={job.id}
            job={job}
            isActive={activeJobIds.includes(job.id)}
            metrics={jobMetrics[job.id]}
            onPause={() => pauseJob(job.id)}
            onResume={() => resumeJob(job.id)}
            onRetry={() => retryJob(job.id)}
            onCancel={() => cancelJob(job.id)}
          />
        ))}

        {!visible.length && (
          <div className="rounded-xl border border-dashed border-white/[0.08] bg-black/20 px-4 py-10 text-center text-[0.82rem] text-[var(--text-muted)]">
            {t("homeNoItems")}
          </div>
        )}
      </div>

      {ordered.length > 6 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className="mt-3 self-start rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)]"
        >
          {t(expanded ? "homeActivityLess" : "homeActivityMore")} ({visible.length}/{ordered.length})
        </button>
      )}
    </section>
  );
}
