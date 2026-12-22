import { useEffect, useState } from "react";
import {
  Bell,
  Download,
  ExternalLink,
  RefreshCw,
  Settings,
  X,
} from "lucide-react";
import {
  inAppNotificationFeed,
  type AppNotification,
} from "../../lib/notifications/in-app-feed";
import { openUpdateDownload } from "../../lib/updater";
import { openPlatform } from "../../lib/open-site";
import { BP_PORTAL_URL } from "../../lib/site";
import { Button } from "../ui/Button";
import { useLocale } from "../../i18n/LocaleContext";

type NotificationBellProps = {
  onOpenPortal?: () => void;
  onOpenSettings?: () => void;
};

function severityClass(severity: AppNotification["severity"]) {
  switch (severity) {
    case "error":
      return "border-red-500/25 bg-red-500/[0.08] text-red-200";
    case "warning":
      return "border-amber-500/25 bg-amber-500/[0.08] text-amber-100";
    case "success":
      return "border-[var(--accent-border)] bg-[var(--accent-soft)] text-emerald-100";
    default:
      return "border-white/[0.07] bg-white/[0.03] text-zinc-200";
  }
}

function kindIcon(kind: AppNotification["kind"]) {
  if (kind === "update") return <RefreshCw className="h-3.5 w-3.5 flex-shrink-0 text-[var(--accent)]" />;
  if (kind === "download") return <Download className="h-3.5 w-3.5 flex-shrink-0 text-[var(--accent)]" />;
  if (kind === "plan") return <ExternalLink className="h-3.5 w-3.5 flex-shrink-0 text-amber-300" />;
  return <Bell className="h-3.5 w-3.5 flex-shrink-0 text-[var(--text-secondary)]" />;
}

export function NotificationBell({ onOpenPortal, onOpenSettings }: NotificationBellProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>(() => inAppNotificationFeed.list());

  useEffect(() => inAppNotificationFeed.subscribe(setItems), []);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      const root = document.getElementById("app-notification-bell");
      if (root && !root.contains(target)) setOpen(false);
    }
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const unread = items.filter((item) => !item.read).length;
  const hasAlert = unread > 0;
  const hasError = items.some((item) => !item.read && item.severity === "error");

  async function handleAction(item: AppNotification) {
    inAppNotificationFeed.markRead(item.id);
    const action = item.action;
    if (!action) return;

    setOpen(false);
    if (action.type === "portal") {
      onOpenPortal?.();
      return;
    }
    if (action.type === "settings") {
      onOpenSettings?.();
      return;
    }
    if (action.type === "update") {
      inAppNotificationFeed.push({
        kind: "update",
        severity: "info",
        title: t("notificationsUpdateDownloading"),
        body: t("settingsDownloadingUpdate"),
        dedupeKey: "update-downloading",
      });
      try {
        await openUpdateDownload(action.url);
        inAppNotificationFeed.push({
          kind: "update",
          severity: "success",
          title: t("notificationsUpdateDownloadStarted"),
          body: action.url,
          dedupeKey: `update-downloaded:${action.url}`,
        });
      } catch {
        /* erro já notificado em openUpdateDownload */
      }
      return;
    }
    if (action.type === "url") {
      await openPlatform(action.url);
    }
  }

  return (
    <div id="app-notification-bell" className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((current) => !current);
          if (!open) inAppNotificationFeed.markAllRead();
        }}
        className={`relative inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
          hasAlert
            ? "border-amber-500/35 bg-amber-500/12 text-amber-300 hover:bg-amber-500/20"
            : "border-white/[0.08] bg-white/[0.03] text-[var(--text-secondary)] hover:bg-white/[0.07] hover:text-white"
        }`}
        aria-label={
          hasAlert ? t("notificationsCountAria", { count: unread }) : t("notificationsTitle")
        }
        title={hasAlert ? t("notificationsNewAria", { count: unread }) : t("notificationsTitle")}
      >
        <Bell className="h-4 w-4" />
        {hasAlert && (
          <span
            className={`absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full ${
              hasError ? "bg-red-400" : "bg-amber-400"
            }`}
          />
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-[100] mt-2 w-[22rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-white/[0.1] bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-popover)]">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <p className="text-eyebrow text-[var(--text-muted)]">{t("notificationsTitle")}</p>
            {items.length > 0 && (
              <button
                type="button"
                className="text-[11px] font-semibold text-[var(--text-muted)] transition-colors hover:text-white"
                onClick={() => inAppNotificationFeed.clear()}
              >
                {t("commonClear")}
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="mt-3 rounded-xl border border-white/[0.05] bg-black/25 px-3.5 py-5 text-center text-[0.8rem] text-[var(--text-muted)]">
              {t("notificationsEmpty")}
            </p>
          ) : (
            <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-0.5">
              {items.map((item) => (
                <li
                  key={item.id}
                  className={`rounded-xl border px-3 py-2.5 text-sm ${severityClass(item.severity)}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-[0.82rem] font-bold text-white">
                        {kindIcon(item.kind)}
                        <span className="truncate">{item.title}</span>
                      </p>
                      <p className="mt-1 text-[0.75rem] leading-relaxed opacity-85">{item.body}</p>
                      {item.action && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="mt-2"
                          onClick={() => void handleAction(item)}
                        >
                          {item.action.type === "portal" || item.action.type === "url" ? (
                            <ExternalLink className="h-3.5 w-3.5" />
                          ) : item.action.type === "settings" ? (
                            <Settings className="h-3.5 w-3.5" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          {item.action.label}
                        </Button>
                      )}
                    </div>
                    <button
                      type="button"
                      className="rounded-md p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-white"
                      aria-label={t("notificationsDismiss")}
                      onClick={() => inAppNotificationFeed.dismiss(item.id)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 flex gap-2 border-t border-white/[0.06] pt-2.5">
            <Button
              variant="ghost"
              size="sm"
              className="flex-1"
              onClick={() => {
                setOpen(false);
                if (onOpenPortal) onOpenPortal();
                else void openPlatform(BP_PORTAL_URL);
              }}
            >
              {t("navPortal")}
            </Button>
            {onOpenSettings && (
              <Button
                variant="ghost"
                size="sm"
                className="flex-1"
                onClick={() => {
                  setOpen(false);
                  onOpenSettings();
                }}
              >
                {t("navSettings")}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
