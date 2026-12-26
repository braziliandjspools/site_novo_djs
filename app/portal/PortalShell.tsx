"use client";

import Link from "next/link";
import {
  CreditCard,
  Code2,
  HeadphonesIcon,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Music2,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { BrsLogo } from "../components/BrsLogo";
import { SiteNotificationBell } from "../components/notifications/SiteNotificationBell";
import { APP_TOP_CHROME, APP_TOP_CHROME_ROW, APP_TOP_CHROME_ROW_H } from "../lib/app-chrome";
import { MusicasUserMenu } from "../musicas/components/MusicasUserMenu";
import { portalPath, type PortalView } from "./portal-routes";

export type { PortalView };

type PortalShellProps = {
  userName: string;
  profileImageUrl: string | null;
  activeView: PortalView;
  onNavigate: (view: PortalView) => void;
  onLogout: () => void;
  hasPools: boolean;
  hasAllavsoft: boolean;
  hasVip?: boolean;
  hasActivePlan?: boolean;
  children: React.ReactNode;
};

const navItems: { id: PortalView; label: string; icon: typeof Home }[] = [
  { id: "dashboard", label: "Painel", icon: Home },
  { id: "services", label: "Meus Serviços", icon: LayoutGrid },
  { id: "service-music-producer", label: "Produções", icon: Music2 },
  { id: "scripts", label: "Scripts", icon: Code2 },
  { id: "music-assistant", label: "Assistente Musical", icon: Sparkles },
  { id: "account", label: "Minha Conta", icon: User },
  { id: "support", label: "Suporte", icon: HeadphonesIcon },
];

function NavLink({
  href,
  active,
  onClick,
  icon: Icon,
  label,
  sub = false,
}: {
  href: string;
  active: boolean;
  onClick: () => void;
  icon?: typeof Home;
  label: string;
  sub?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`relative flex w-full items-center gap-3 rounded-xl text-sm font-semibold uppercase tracking-wide transition-all duration-200 ${
        sub ? "px-3 py-2 text-[11px]" : "px-3 py-2.5 text-xs"
      } ${
        active
          ? "bg-gradient-to-r from-[#009739]/25 via-[#009739]/10 to-transparent text-[#00ff9d] shadow-[inset_3px_0_0_0_#00ff9d]"
          : "text-zinc-400 hover:bg-white/5 hover:text-white"
      }`}
    >
      {Icon && <Icon className="h-4 w-4 flex-shrink-0" />}
      {label}
    </Link>
  );
}

export function PortalShell({
  userName,
  profileImageUrl,
  activeView,
  onNavigate,
  onLogout,
  hasPools,
  hasAllavsoft,
  hasVip,
  hasActivePlan = false,
  children,
}: PortalShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const firstName = userName.split(" ")[0];
  const vipActive = hasVip ?? hasPools;

  const serviceViews: PortalView[] = [];
  if (hasPools) serviceViews.push("service-pools");
  if (hasAllavsoft) serviceViews.push("service-allavsoft");

  const isServiceDetail = serviceViews.includes(activeView);

  return (
    <div className="flex min-h-screen w-full max-w-[100vw] overflow-x-clip bg-[#121212] text-zinc-100">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] flex-col border-r border-white/10 bg-[#0a0a0a] transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="border-b border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent px-5 pb-5 pt-[max(1.25rem,env(safe-area-inset-top,0px),env(titlebar-area-height,0px))]">
          <BrsLogo href="/" className="h-10 w-auto max-w-[220px] object-contain object-left" />
          <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600">Client Area</p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.filter(({ id }) => id !== "scripts" || hasActivePlan).map(({ id, label, icon }) => (
            <NavLink
              key={id}
              href={portalPath(id)}
              active={activeView === id || (id === "services" && isServiceDetail)}
              onClick={() => {
                onNavigate(id);
                setMobileOpen(false);
              }}
              icon={icon}
              label={label}
            />
          ))}

          {isServiceDetail && (
            <div className="mt-3 border-t border-white/10 pt-3">
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-600">Serviço</p>
              {hasPools && (
                <NavLink
                  href={portalPath("service-pools")}
                  active={activeView === "service-pools"}
                  onClick={() => {
                    onNavigate("service-pools");
                    setMobileOpen(false);
                  }}
                  label="Pools VIP"
                  sub
                />
              )}
              {hasAllavsoft && (
                <NavLink
                  href={portalPath("service-allavsoft")}
                  active={activeView === "service-allavsoft"}
                  onClick={() => {
                    onNavigate("service-allavsoft");
                    setMobileOpen(false);
                  }}
                  label="Allavsoft"
                  sub
                />
              )}
            </div>
          )}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="mb-2 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2.5">
            {profileImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profileImageUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/15" />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#009739] to-[#1db954] text-sm font-black text-white ring-1 ring-white/15">
                {(firstName ?? "?").charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight text-white">{userName}</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500">{vipActive ? "Cliente VIP" : "Área do cliente"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-zinc-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          className="fixed inset-0 z-30 bg-black/80 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className={`${APP_TOP_CHROME} z-20`}>
          <div className="br-stripe" />
          <div className={`${APP_TOP_CHROME_ROW} min-h-16 flex-nowrap justify-between gap-2 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:py-0 sm:pt-0 ${APP_TOP_CHROME_ROW_H} max-w-none px-3 sm:px-6`}>
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <button
                type="button"
                className="rounded-full border border-white/10 bg-white/[0.04] p-2 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
                onClick={() => setMobileOpen(true)}
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-[-0.01em] text-white">
                  Olá, <span className="text-[#1db954]">{firstName}</span>
                </p>
                <p className="truncate text-[10px] font-bold uppercase tracking-[0.1em] text-zinc-500 sm:text-[11px] sm:tracking-[0.14em]">
                  Área do cliente
                </p>
              </div>
            </div>
            <div className="app-no-drag flex flex-shrink-0 items-center justify-end gap-1.5 sm:gap-2">
              <SiteNotificationBell />
              <MusicasUserMenu userName={userName} profileImageUrl={profileImageUrl} hasVip={vipActive} onLogout={() => void onLogout()} />
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-x-clip bg-[#121212] bg-[radial-gradient(ellipse_65%_42%_at_50%_0%,rgba(29,185,84,0.07),transparent)] p-3 sm:p-6 lg:p-8">{children}</main>

        <footer className="border-t border-white/10 bg-[#0a0a0a] px-6 py-3 text-center text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-600">
          Brazilian Remix Service · Client Area
        </footer>
      </div>
    </div>
  );
}

export function PortalCard({
  title,
  children,
  className = "",
  action,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border border-white/[0.08] bg-[#17181a] shadow-[0_18px_44px_-18px_rgba(0,0,0,0.65)] ring-1 ring-white/[0.02] ${className}`}
    >
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-white/[0.03] px-5 py-3.5 lg:px-7 lg:py-4">
          <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-300 lg:text-sm">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-5 lg:p-7">{children}</div>
    </div>
  );
}

export function PortalPageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-white">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>}
      <div className="mt-3 h-0.5 w-20 rounded-full bg-gradient-to-r from-[#009739] via-[#FFDF00] to-[#1db954]" />
    </div>
  );
}

export function PortalBadge({
  children,
  variant = "green",
}: {
  children: React.ReactNode;
  variant?: "green" | "amber" | "red";
}) {
  const styles = {
    green: "border-[#009739]/40 bg-[#009739]/15 text-[#00ff9d]",
    amber: "border-amber-500/40 bg-amber-500/10 text-amber-400",
    red: "border-red-500/40 bg-red-500/10 text-red-400",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${styles[variant]}`}
    >
      <span className="h-1 w-1 shrink-0 rounded-full bg-current" />
      {children}
    </span>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof CreditCard;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="group min-w-0 w-full rounded-2xl border border-white/[0.08] bg-[#17181a] bg-gradient-to-b from-white/[0.04] to-transparent p-4 shadow-[0_14px_36px_-18px_rgba(0,0,0,0.6)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#009739]/40 sm:p-5 lg:min-h-[148px] lg:p-7">
      <div className="flex h-full items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-zinc-500 lg:text-xs lg:tracking-[0.12em]">
            {label}
          </p>
          <p className="font-display mt-2 truncate text-2xl font-extrabold leading-tight tracking-tight text-white lg:mt-3 lg:text-[1.75rem]">
            {value}
          </p>
          {hint && <p className="mt-1.5 text-xs leading-snug text-zinc-500 lg:mt-2 lg:text-sm">{hint}</p>}
        </div>
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#009739]/30 to-[#1db954]/10 ring-1 ring-[#009739]/30 transition-all duration-300 group-hover:from-[#009739]/40 lg:h-14 lg:w-14">
          <Icon className="h-6 w-6 text-[#00ff9d] lg:h-7 lg:w-7" strokeWidth={2} />
        </div>
      </div>
    </div>
  );
}

export function PortalButton({
  children,
  onClick,
  href,
  variant = "primary",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: "primary" | "accent" | "ghost";
}) {
  const className = {
    primary:
      "inline-flex items-center gap-2 rounded-full bg-[#00ff9d] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-black shadow-[0_10px_26px_-10px_rgba(0,255,157,0.55)] transition-all hover:bg-[#00e68a] active:scale-[0.98]",
    accent:
      "inline-flex items-center gap-2 rounded-full bg-[#009739] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-all hover:bg-[#00B347] active:scale-[0.98]",
    ghost:
      "inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-300 transition-all hover:border-white/25 hover:text-white active:scale-[0.98]",
  }[variant];

  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={className}>
      {children}
    </button>
  );
}
