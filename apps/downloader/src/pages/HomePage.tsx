import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FolderOpen,
  ListOrdered,
  RefreshCw,
  Settings,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { useToast } from "../components/ui/Toast";
import { useDownloadManager } from "../context/DownloadManagerContext";
import { openPlatform } from "../lib/open-site";
import { openDownloadDir } from "../lib/native/download";
import { SITE_NAME } from "../lib/site";
import type { AppRoute } from "../components/layout/Sidebar";
import type { DownloadJob } from "../lib/api/jobs";
import { HomeActivity } from "../components/downloads/HomeActivity";
import { ImportPackPanel } from "../components/ImportPackPanel";
import { useLocale } from "../i18n/LocaleContext";

type HomePageProps = {
  userName: string;
  onNavigate: (route: AppRoute) => void;
};

function countByStatus(jobs: DownloadJob[], activeJobIds: number[]) {
  const downloading = jobs.filter(
    (job) => job.status === "DOWNLOADING" || job.status === "PAUSED" || activeJobIds.includes(job.id),
  ).length;
  const queue = jobs.filter(
    (job) => job.status === "PENDING" || job.status === "RECEIVED" || job.status === "FAILED",
  ).length;
  const completed = jobs.filter((job) => job.status === "COMPLETED").length;
  return { downloading, queue, completed };
}

export function HomePage({ userName, onNavigate }: HomePageProps) {
  const { t } = useLocale();
  const { showToast } = useToast();
  const { jobs, connectionState, activeJobIds, pendingCount, syncNow, workerError } =
    useDownloadManager();
  const firstName = userName.split(" ")[0] ?? userName;
  const counts = countByStatus(jobs, activeJobIds);
  const isOffline = connectionState === "offline";
  const isConnecting = connectionState === "connecting";
  const [syncing, setSyncing] = useState(false);
  const lastOfflineToast = useRef(false);
  const lastWorkerError = useRef<string | null>(null);

  useEffect(() => {
    if (!syncing) return;
    const doneTimer = window.setTimeout(() => {
      setSyncing(false);
      showToast(t("homeSyncedBody"), "success");
    }, 1400);
    return () => window.clearTimeout(doneTimer);
  }, [showToast, syncing, t]);

  useEffect(() => {
    if (isOffline && !lastOfflineToast.current) {
      showToast(t("homeOfflineWarning"), "warning");
      lastOfflineToast.current = true;
    }
    if (!isOffline) lastOfflineToast.current = false;
  }, [isOffline, showToast, t]);

  useEffect(() => {
    if (!workerError) {
      lastWorkerError.current = null;
      return;
    }
    if (lastWorkerError.current === workerError) return;
    lastWorkerError.current = workerError;
    showToast(workerError, "error");
  }, [showToast, workerError]);

  function handleSync() {
    if (syncing) return;
    setSyncing(true);
    showToast(t("homeSyncingBody", { site: SITE_NAME }), "info");
    syncNow();
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      {/* Compact Studio Welcome Banner */}
      <section className="studio-card relative overflow-hidden rounded-2xl">
        <img
          src="/images/home-hero.jpg"
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-25 saturate-50"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0e1218]/95 via-[#0e1218]/85 to-[#0e1218]/60"
          aria-hidden
        />

        <div className="relative z-10 flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center">
          <div className="min-w-0 max-w-2xl">
            <p className="text-eyebrow text-[var(--accent)]">{t("homeWelcomeEyebrow")}</p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white">
              {t("homeWelcome", { name: firstName })}
            </h2>
            <p className="mt-1.5 text-[0.84rem] leading-relaxed text-[var(--text-secondary)]">
              {t("homeIntro", { site: SITE_NAME })}
            </p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap gap-2">
            <Button onClick={() => void openPlatform()}>
              <ExternalLink className="h-4 w-4" />
              {t("commonOpenPlatform")}
            </Button>
            <Button variant="secondary" disabled={syncing} onClick={handleSync}>
              <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? t("homeSyncing") : t("homeSync")}
            </Button>
          </div>
        </div>
      </section>

      {/* Monochrome Studio KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          icon={Download}
          label={t("homeStatDownloading")}
          value={counts.downloading}
          hint={t("homeStatDownloadingHint", { count: activeJobIds.length })}
          highlight={counts.downloading > 0}
          onClick={() => onNavigate("downloads")}
        />
        <StatTile
          icon={ListOrdered}
          label={t("homeStatsQueue")}
          value={counts.queue || pendingCount}
          hint={t("homeStatQueueHint")}
          onClick={() => onNavigate("queue")}
        />
        <StatTile
          icon={CheckCircle2}
          label={t("homeStatsCompleted")}
          value={counts.completed}
          hint={t("homeStatCompletedHint")}
          onClick={() => onNavigate("completed")}
        />
        <StatTile
          icon={isOffline ? WifiOff : Wifi}
          label={t("homeStatConnection")}
          value={
            isOffline
              ? t("commonOffline")
              : isConnecting
                ? t("connectionConnecting")
                : t("commonOnline")
          }
          hint={
            isOffline
              ? t("homeStatConnectionOffline")
              : isConnecting
                ? t("connectionConnecting")
                : t("homeStatConnectionOnline")
          }
          tone={isOffline ? "danger" : isConnecting ? "warning" : "accent"}
          onClick={handleSync}
        />
      </div>

      {/* Main 2-Column Studio Workspace */}
      <div className="grid items-start gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <HomeActivity onNavigate={onNavigate} />
        </div>

        <div className="flex flex-col gap-4 xl:col-span-5">
          <ImportPackPanel />

          {/* Compact Utility Shortcuts */}
          <div className="studio-card rounded-2xl p-4">
            <p className="text-eyebrow mb-3 text-[var(--text-muted)]">{t("homeShortcuts")}</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => void openDownloadDir()}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-3 text-center transition-colors hover:border-white/[0.15] hover:bg-white/[0.06]"
              >
                <FolderOpen className="h-4 w-4 text-[var(--accent)]" />
                <span className="text-[0.74rem] font-semibold text-zinc-200">
                  {t("jobsActionOpenFolder")}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("portal")}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-3 text-center transition-colors hover:border-white/[0.15] hover:bg-white/[0.06]"
              >
                <CreditCard className="h-4 w-4 text-[var(--text-secondary)]" />
                <span className="text-[0.74rem] font-semibold text-zinc-200">{t("navPortal")}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("settings")}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-3 text-center transition-colors hover:border-white/[0.15] hover:bg-white/[0.06]"
              >
                <Settings className="h-4 w-4 text-[var(--text-secondary)]" />
                <span className="text-[0.74rem] font-semibold text-zinc-200">
                  {t("navSettings")}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  highlight = false,
  tone = "neutral",
  onClick,
}: {
  icon: typeof Download;
  label: string;
  value: string | number;
  hint: string;
  highlight?: boolean;
  tone?: "neutral" | "accent" | "warning" | "danger";
  onClick: () => void;
}) {
  const valueColor =
    tone === "danger"
      ? "text-red-400"
      : tone === "warning"
        ? "text-amber-300"
        : tone === "accent" || highlight
          ? "text-[var(--accent)]"
          : "text-white";

  const iconColor =
    tone === "danger"
      ? "bg-red-500/10 text-red-400"
      : tone === "warning"
        ? "bg-amber-500/10 text-amber-300"
        : tone === "accent" || highlight
          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
          : "bg-white/[0.05] text-[var(--text-secondary)]";

  return (
    <button
      type="button"
      onClick={onClick}
      className="studio-card group flex flex-col rounded-2xl px-4 py-4 text-left transition-colors hover:border-white/[0.14] hover:bg-[var(--bg-elevated)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-eyebrow text-[var(--text-muted)]">{label}</span>
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${iconColor}`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <p className={`font-mono-num mt-2.5 text-2xl font-bold tracking-tight ${valueColor}`}>
        {value}
      </p>
      <p className="mt-1 truncate text-[0.75rem] text-[var(--text-muted)]">{hint}</p>
    </button>
  );
}
