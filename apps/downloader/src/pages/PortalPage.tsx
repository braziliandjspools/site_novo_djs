import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  ShieldCheck,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/Button";
import { Panel } from "../components/ui/Panel";
import { openPlatform } from "../lib/open-site";
import { BP_PORTAL_URL, SITE_NAME } from "../lib/site";
import { useLocale } from "../i18n/LocaleContext";

export function PortalPage() {
  const { t } = useLocale();
  const { user } = useAuth();
  const billing = user?.billing;
  const planLabel = user?.planLabel || user?.servicesLabel || "—";
  const services = user?.services;

  const isExpired = Boolean(billing?.expired);
  const isExpiring = !isExpired && Boolean(billing?.expiringSoon);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      {/* Status Banner Card */}
      <section className="studio-card overflow-hidden rounded-2xl">
        <div className="br-stripe-thin" />
        <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ring-1 ${
                isExpired
                  ? "bg-red-500/12 text-red-400 ring-red-500/25"
                  : isExpiring
                    ? "bg-amber-500/12 text-amber-300 ring-amber-500/25"
                    : "bg-[var(--accent-soft)] text-[var(--accent)] ring-[var(--accent-border)]"
              }`}
            >
              {isExpired || isExpiring ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <CheckCircle2 className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold text-white">{planLabel}</h2>
                <span
                  className={`rounded-md px-2 py-0.5 text-[0.68rem] font-bold uppercase tracking-wider ${
                    isExpired
                      ? "bg-red-500/15 text-red-300"
                      : isExpiring
                        ? "bg-amber-500/15 text-amber-200"
                        : "bg-[var(--accent-soft)] text-[var(--accent)]"
                  }`}
                >
                  {isExpired ? t("portalExpired") : t("portalActive")}
                </span>
              </div>
              <p className="mt-1 text-[0.82rem] leading-relaxed text-[var(--text-secondary)]">
                {isExpired
                  ? t("portalExpiredNotice")
                  : isExpiring
                    ? t("portalExpiringNotice", {
                        days: billing?.daysUntilDue ?? 0,
                        date: billing?.nextDueLabel ?? "—",
                      })
                    : t("portalOkNotice")}
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            className="flex-shrink-0"
            onClick={() => void openPlatform(BP_PORTAL_URL)}
          >
            <ExternalLink className="h-4 w-4" />
            {t("portalOpenRenew")}
          </Button>
        </div>
      </section>

      {/* Account & Billing Details */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Panel title={t("portalAccount")}>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-[var(--text-secondary)]">
              <User className="h-5 w-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="truncate text-sm font-bold text-white">{user?.name ?? "—"}</p>
              <p className="truncate text-xs text-[var(--text-secondary)]">
                {user?.email?.trim() || "—"}
              </p>
              {user?.whatsapp && (
                <p className="font-mono-num text-xs text-[var(--text-muted)]">
                  {t("portalWhatsapp", { value: user.whatsapp })}
                </p>
              )}
            </div>
          </div>
        </Panel>

        <Panel title={t("portalPlan")}>
          <dl className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-2">
              <dt className="text-[var(--text-muted)]">{t("portalPlan")}</dt>
              <dd className="font-semibold text-[var(--accent)]">{planLabel}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-2">
              <dt className="text-[var(--text-muted)]">{t("portalExpires")}</dt>
              <dd className="font-mono-num font-semibold text-white">
                {billing?.nextDueLabel || t("portalNoDueDate")}
              </dd>
            </div>
            {user?.monthlyValueLabel && (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[var(--text-muted)]">{t("portalMonthly", { value: "" }).replace(/:\s*$/, "")}</dt>
                <dd className="font-mono-num font-semibold text-white">{user.monthlyValueLabel}</dd>
              </div>
            )}
          </dl>
        </Panel>
      </div>

      {/* Active Services & Hints */}
      <Panel title={t("portalActiveServices")} description={t("portalDescription", { site: SITE_NAME })}>
        {services && (
          <div className="grid gap-2.5 sm:grid-cols-2">
            <ServiceBadge label={t("portalPoolsVip")} active={Boolean(services.poolsVip)} />
            <ServiceBadge label={t("portalAllavsoft")} active={Boolean(services.allavsoft)} />
          </div>
        )}

        <ul className="mt-4 space-y-2 border-t border-white/[0.06] pt-4 text-[0.8rem] text-[var(--text-secondary)]">
          <li className="flex items-start gap-2.5">
            <CreditCard className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--accent)]" />
            <span>{t("portalPaymentHint")}</span>
          </li>
          <li className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--accent)]" />
            <span>{t("portalServicesHint")}</span>
          </li>
        </ul>
      </Panel>
    </div>
  );
}

function ServiceBadge({ label, active }: { label: string; active: boolean }) {
  return (
    <div
      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-semibold ${
        active
          ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-white"
          : "border-white/[0.06] bg-black/25 text-[var(--text-muted)]"
      }`}
    >
      <span>{label}</span>
      <span
        className={`h-2 w-2 rounded-full ${active ? "bg-[var(--accent)]" : "bg-white/15"}`}
        aria-hidden
      />
    </div>
  );
}
