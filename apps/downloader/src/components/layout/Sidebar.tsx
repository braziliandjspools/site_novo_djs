import {
  CheckCircle2,
  CreditCard,
  Download,
  History,
  Home,
  ListOrdered,
  LogOut,
  Search,
  Settings,
} from "lucide-react";

import { BrsLogo } from "../Branding/BrsLogo";
import { WEBUI_VERSION } from "../../lib/app-info";
import { isMusicSearchEnabled } from "../../lib/features";
import { useLocale, type MessageKey } from "../../i18n/LocaleContext";
import type { ConnectionState } from "../../lib/download/types";
import type { DeviceInfo } from "../../context/AuthContext";

export type AppRoute =
  | "home"
  | "downloads"
  | "queue"
  | "completed"
  | "history"
  | "portal"
  | "search"
  | "settings";

type SidebarProps = {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  device: DeviceInfo;
  connectionState: ConnectionState;
  syncError?: string | null;
  userName: string;
  profileImageUrl?: string | null;
  onLogout: () => void;
  counts?: {
    downloads: number;
    queue: number;
    completed: number;
  };
};

type NavItem = {
  id: AppRoute;
  labelKey: MessageKey;
  icon: typeof Download;
  countKey?: keyof NonNullable<SidebarProps["counts"]>;
  accentBadge?: boolean;
  featureFlag?: "musicSearch";
};

const TRANSFER_ITEMS: NavItem[] = [
  { id: "home", labelKey: "navHome", icon: Home },
  { id: "downloads", labelKey: "navDownloads", icon: Download, countKey: "downloads", accentBadge: true },
  { id: "queue", labelKey: "navQueue", icon: ListOrdered, countKey: "queue" },
  { id: "completed", labelKey: "navCompleted", icon: CheckCircle2, countKey: "completed" },
  { id: "history", labelKey: "navHistory", icon: History },
  { id: "search", labelKey: "navSearch", icon: Search, featureFlag: "musicSearch" },
];

const ACCOUNT_ITEMS: NavItem[] = [
  { id: "portal", labelKey: "navPortal", icon: CreditCard },
  { id: "settings", labelKey: "navSettings", icon: Settings },
];

function isNavVisible(item: NavItem) {
  if (item.featureFlag === "musicSearch") return isMusicSearchEnabled;
  return true;
}

export function Sidebar({
  activeRoute,
  onNavigate,
  device,
  connectionState,
  syncError,
  userName,
  profileImageUrl,
  onLogout,
  counts,
}: SidebarProps) {
  const { t } = useLocale();
  const firstName = userName.split(" ")[0] ?? userName;
  const isOffline = connectionState === "offline";
  const isConnecting = connectionState === "connecting";

  function renderNavGroup(titleKey: MessageKey, items: NavItem[]) {
    return (
      <div>
        <p className="px-3 pb-1.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          {t(titleKey)}
        </p>
        <div className="space-y-0.5">
          {items.filter(isNavVisible).map(({ id, labelKey, icon: Icon, countKey, accentBadge }) => {
            const active = activeRoute === id;
            const badge = countKey && counts ? counts[countKey] : 0;

            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={active ? "page" : undefined}
                className={`group relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[0.86rem] font-semibold tracking-[-0.01em] transition-colors ${
                  active
                    ? "bg-white/[0.07] text-white"
                    : "text-[var(--text-secondary)] hover:bg-white/[0.04] hover:text-zinc-100"
                }`}
              >
                {active && (
                  <span
                    className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-[var(--accent)]"
                    aria-hidden
                  />
                )}
                <Icon
                  className={`h-[17px] w-[17px] flex-shrink-0 transition-colors ${
                    active
                      ? "text-[var(--accent)]"
                      : "text-[var(--text-muted)] group-hover:text-zinc-300"
                  }`}
                />
                <span className="flex-1 truncate">{t(labelKey)}</span>
                {badge > 0 && (
                  <span
                    className={`font-mono-num min-w-[20px] rounded-md px-1.5 py-0.5 text-center text-[0.68rem] font-bold leading-none ${
                      accentBadge
                        ? "bg-[var(--accent)] text-[#06110a]"
                        : "bg-white/[0.08] text-zinc-200"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <aside className="flex h-full w-[224px] flex-shrink-0 flex-col border-r border-white/[0.06] bg-[var(--bg-chrome)]">
      <div className="br-stripe-thin w-full flex-shrink-0" aria-hidden />

      {/* Brand */}
      <div className="flex items-center justify-between gap-2 px-4 pb-4 pt-4">
        <BrsLogo className="h-7 w-auto max-w-[138px] object-contain object-left" />
        <span className="font-mono-num rounded-md border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[0.64rem] font-semibold text-[var(--text-muted)]">
          v{WEBUI_VERSION}
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-2">
        {renderNavGroup("navGroupTransfers", TRANSFER_ITEMS)}
        {renderNavGroup("navGroupAccount", ACCOUNT_ITEMS)}
      </nav>

      {/* Compact Account Footer */}
      <div className="border-t border-white/[0.06] p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.03] px-2.5 py-2">
          {profileImageUrl ? (
            <img
              src={profileImageUrl}
              alt={firstName}
              className="h-8 w-8 flex-shrink-0 rounded-lg border border-white/15 object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-xs font-extrabold text-[var(--accent)] ring-1 ring-[var(--accent-border)]">
              {(firstName[0] ?? "B").toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.82rem] font-bold text-white">{firstName}</p>
            <p
              className="mt-0.5 flex items-center gap-1.5 truncate text-[0.68rem] text-[var(--text-muted)]"
              title={syncError || `${device.deviceName} · ${device.platformLabel}`}
            >
              <span
                className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${
                  isOffline || syncError
                    ? "bg-red-400"
                    : isConnecting
                      ? "bg-amber-400"
                      : "bg-[var(--accent)]"
                }`}
                aria-hidden
              />
              <span className="truncate">{device.deviceName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title={t("navLogout")}
            aria-label={t("navLogout")}
            className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-white/[0.07] hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
