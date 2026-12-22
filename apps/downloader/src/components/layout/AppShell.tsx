import { useEffect, useState, type ReactNode } from "react";
import { ExternalLink, MessageCircle, RefreshCw } from "lucide-react";
import type { AppRoute } from "./Sidebar";
import { Sidebar } from "./Sidebar";
import { StatusFooterBar } from "./StatusFooterBar";
import { NotificationBell } from "./NotificationBell";
import { UpdateAvailableModal } from "../UpdateAvailableModal";
import { useDownloadManager } from "../../context/DownloadManagerContext";
import { useToast } from "../ui/Toast";
import type { ConnectionState } from "../../lib/download/types";
import type { DeviceInfo, PlanBillingInfo } from "../../context/AuthContext";
import { useAppNotifications } from "../../hooks/useAppNotifications";
import { openPlatform } from "../../lib/open-site";
import { SITE_NAME, supportWhatsAppUrl } from "../../lib/site";
import { useLocale } from "../../i18n/LocaleContext";

type AppShellProps = {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  title: string;
  subtitle?: string;
  userName: string;
  profileImageUrl?: string | null;
  device: DeviceInfo;
  connectionState: ConnectionState;
  syncError?: string | null;
  billing?: PlanBillingInfo | null;
  counts?: {
    downloads: number;
    queue: number;
    completed: number;
  };
  onLogout: () => void;
  children: ReactNode;
};

export function AppShell({
  activeRoute,
  onNavigate,
  title,
  subtitle,
  userName,
  profileImageUrl,
  device,
  connectionState,
  syncError,
  billing,
  counts,
  onLogout,
  children,
}: AppShellProps) {
  useAppNotifications(billing);
  const { t } = useLocale();
  const { showToast } = useToast();
  const { syncNow } = useDownloadManager();
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!syncing) return;
    const timer = window.setTimeout(() => {
      setSyncing(false);
      showToast(t("homeSyncedBody"), "success");
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [showToast, syncing, t]);

  function handleSync() {
    if (syncing) return;
    setSyncing(true);
    showToast(t("homeSyncingBody", { site: SITE_NAME }), "info");
    syncNow();
  }

  return (
    <div className="flex h-full min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <UpdateAvailableModal />

      <Sidebar
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        device={device}
        connectionState={connectionState}
        syncError={syncError}
        userName={userName}
        profileImageUrl={profileImageUrl}
        counts={counts}
        onLogout={onLogout}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Slim Studio Topbar */}
        <header className="relative z-50 flex h-14 flex-shrink-0 items-center justify-between gap-4 border-b border-white/[0.06] bg-[var(--bg-chrome)] px-6">
          <div className="flex min-w-0 items-baseline gap-3">
            <h1 className="font-display truncate text-[1.1rem] font-bold tracking-[-0.02em] text-white">
              {title}
            </h1>
            {subtitle && (
              <p className="hidden truncate text-[0.78rem] text-[var(--text-muted)] lg:block">
                {subtitle}
              </p>
            )}
          </div>

          <div className="relative z-[60] flex flex-shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={syncing}
              onClick={handleSync}
              title={t("homeSync")}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-[0.75rem] font-semibold text-zinc-200 transition-colors hover:border-white/[0.16] hover:bg-white/[0.07] hover:text-white disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin text-[var(--accent)]" : ""}`} />
              <span className="hidden md:inline">{syncing ? t("homeSyncing") : t("homeSync")}</span>
            </button>

            <button
              type="button"
              onClick={() => void openPlatform()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 text-[0.75rem] font-bold text-[#06110a] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t("commonOpenPlatform")}</span>
            </button>

            <button
              type="button"
              onClick={() => void openPlatform(supportWhatsAppUrl())}
              title={t("settingsSupportWhatsApp")}
              aria-label={t("settingsSupportWhatsApp")}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[var(--text-secondary)] transition-colors hover:border-[#25D366]/40 hover:bg-[#25D366]/10 hover:text-[#25D366]"
            >
              <MessageCircle className="h-4 w-4" />
            </button>

            <NotificationBell
              onOpenPortal={() => onNavigate("portal")}
              onOpenSettings={() => onNavigate("settings")}
            />
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="studio-canvas min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div key={activeRoute} className="animate-fade-up">
            {children}
          </div>
        </main>

        {/* Fixed Live Telemetry Footer */}
        <StatusFooterBar
          device={device}
          onNavigate={onNavigate}
          onSync={handleSync}
          syncing={syncing}
        />
      </div>
    </div>
  );
}
