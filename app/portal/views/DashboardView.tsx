import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Calendar, LayoutGrid, MessageCircle, Music2, Package, Sparkles } from "lucide-react";
import { whatsappUrl } from "../../lib/site";
import { PortalRenewalPay, PortalRenewPayButton } from "../PortalRenewalPay";
import { PortalBadge, PortalCard, StatCard } from "../PortalShell";
import {
  countServices,
  formatDateBr,
  formatDateTimeBr,
  getGreeting,
  getGreetingHour,
  type PortalData,
} from "../portal-types";
import type { PortalView } from "../PortalShell";

type DashboardViewProps = {
  data: PortalData;
  now: Date;
  onNavigate: (view: PortalView) => void;
};

export function DashboardView({ data, now, onNavigate }: DashboardViewProps) {
  const { user, renewables = [] } = data;
  const greeting = getGreeting(getGreetingHour(now));
  const services = countServices(data);
  const hasRecurringBilling = Boolean(user.services.poolsVip || user.services.deemix);

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#009739]/[0.16] via-[#151515] to-[#101010] p-5 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.7)] sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#1db954]/15 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-[#FFDF00]/[0.07] blur-3xl" aria-hidden />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="break-words font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {greeting}, <span className="bg-gradient-to-r from-[#00ff9d] to-[#7dffcb] bg-clip-text text-transparent">{user.name.split(" ")[0]}</span>
            </h1>
            <p className="mt-1.5 text-sm capitalize text-zinc-400">{formatDateTimeBr(now)}</p>
            <div className="mt-4 h-0.5 w-20 rounded-full bg-gradient-to-r from-[#009739] via-[#FFDF00] to-[#1db954]" />
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            {user.active ? <PortalBadge>Conta ativa</PortalBadge> : <PortalBadge variant="red">Conta inativa</PortalBadge>}
            {data.hasSubscriptionPlan && (
              <span className="text-xs font-semibold text-[#FFDF00]">{user.servicesLabel}</span>
            )}
          </div>
        </div>
      </div>

      {renewables.length > 0 && <PortalRenewalPay renewables={renewables} />}

      <div className="grid w-full min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        <StatCard icon={LayoutGrid} label="Serviços ativos" value={String(services)} hint="Licenças no seu plano" />
        <StatCard
          icon={Calendar}
          label={hasRecurringBilling ? "Próximo vencimento" : "Cobrança"}
          value={data.hasSubscriptionPlan ? (hasRecurringBilling ? formatDateBr(user.serviceBilling.poolsVip.dueAt ?? user.nextDueAt) : "Sem vencimento") : "—"}
          hint={data.hasSubscriptionPlan ? (hasRecurringBilling ? "Próximo valor é do VIP" : "Allavsoft vitalício") : "Sem plano contratado"}
        />
        <StatCard
          icon={Package}
          label="Serviços"
          value={data.hasSubscriptionPlan ? user.servicesLabel : "—"}
          hint={data.hasSubscriptionPlan ? "Licenças contratadas" : "Sem serviços ativos"}
        />
        <StatCard
          icon={Calendar}
          label={hasRecurringBilling ? "Valor do VIP" : "Mensalidade"}
          value={data.hasSubscriptionPlan ? (hasRecurringBilling ? user.serviceBilling.poolsVip.valueLabel : "Sem mensalidade") : "—"}
          hint={data.hasSubscriptionPlan ? (hasRecurringBilling ? "Conforme o período contratado" : "Allavsoft: pagamento único") : "Sem plano contratado"}
        />
        <StatCard
          icon={Calendar}
          label="Cliente desde"
          value={formatDateBr(user.createdAt)}
          hint={user.active ? "Conta ativa" : "Conta inativa"}
        />
      </div>

      {!data.hasSubscriptionPlan && (
        <PortalCard className="card-glow">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl tracking-wide text-white">Você ainda não tem um plano ativo</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-400">
                Escolha um plano de licença ou solicite uma produção musical. Seu cadastro já está pronto — basta
                contratar o serviço que preferir.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/plans"
                className="inline-flex items-center gap-2 rounded-full bg-[#00ff9d] px-5 py-2.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[0_10px_26px_-10px_rgba(0,255,157,0.55)] transition-all hover:bg-[#00e68a] active:scale-[0.98]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ver planos
              </Link>
              <Link
                href="/musicproducer#conte-sua-ideia"
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-5 py-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-300 transition-all hover:border-[#1db954]/40 hover:text-white active:scale-[0.98]"
              >
                <Music2 className="h-3.5 w-3.5" />
                Pedir produção
              </Link>
            </div>
          </div>
        </PortalCard>
      )}

      <PortalCard title="Resumo dos serviços">
        <div className="space-y-3 md:hidden">
          {[
            data.pools && {
              name: "Pools VIP",
              badge: <PortalBadge>Ativo</PortalBadge>,
              due: `${user.serviceBilling.poolsVip.valueLabel} · ${formatDateBr(user.serviceBilling.poolsVip.dueAt ?? user.nextDueAt)}`,
              action: () => onNavigate("service-pools"),
              actionLabel: "Gerenciar",
              payKey: "poolsVip" as const,
            },
            data.allavsoft && {
              name: "Allavsoft",
              badge: <PortalBadge>Vitalícia</PortalBadge>,
              due: `${user.serviceBilling.allavsoft.valueLabel} · Sem vencimento`,
              action: () => onNavigate("service-allavsoft"),
              actionLabel: "Gerenciar",
              payKey: null,
            },
            {
              name: "Produção Musical",
              badge: data.musicProducerDeliveries.enabled ? (
                <PortalBadge>Ativo</PortalBadge>
              ) : (
                <PortalBadge variant="amber">Sem faixas</PortalBadge>
              ),
              due: "Minhas produções",
              action: () => onNavigate("service-music-producer"),
              actionLabel: "Ver faixas",
              payKey: null,
            },
          ]
            .filter(Boolean)
            .map((row) => {
              const item = row as {
                name: string;
                badge: ReactNode;
                due: string;
                action: () => void;
                actionLabel: string;
                payKey: "poolsVip" | null;
              };
              return (
                <div key={item.name} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 transition-colors hover:border-[#009739]/35">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-white">{item.name}</p>
                      <p className="mt-1 text-xs text-zinc-500">{item.due}</p>
                    </div>
                    {item.badge}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {item.payKey && (
                      <PortalRenewPayButton service={item.payKey} renewables={renewables} />
                    )}
                    <button
                      type="button"
                      onClick={item.action}
                      className="text-xs font-bold uppercase tracking-wider text-[#00ff9d] hover:underline"
                    >
                      {item.actionLabel}
                    </button>
                  </div>
                </div>
              );
            })}
        </div>

        <div className="hidden md:block">
          <table className="w-full table-fixed text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
                <th className="pb-3 pr-4">Serviço</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Próx. vencimento</th>
                <th className="pb-3">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {data.pools && (
                <tr className="transition-colors hover:bg-white/[0.03]">
                  <td className="py-4 pr-4 font-medium text-white">Pools VIP</td>
                  <td className="py-4 pr-4"><PortalBadge>Ativo</PortalBadge></td>
                  <td className="py-4 pr-4 text-zinc-400">
                    {user.serviceBilling.poolsVip.valueLabel} ·{" "}
                    {formatDateBr(user.serviceBilling.poolsVip.dueAt ?? user.nextDueAt)}
                  </td>
                  <td className="py-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <PortalRenewPayButton service="poolsVip" renewables={renewables} />
                      <button type="button" onClick={() => onNavigate("service-pools")} className="text-xs font-bold uppercase tracking-wider text-[#00ff9d] hover:underline">
                        Gerenciar
                      </button>
                    </div>
                  </td>
                </tr>
              )}
              {data.allavsoft && (
                <tr className="transition-colors hover:bg-white/[0.03]">
                  <td className="py-4 pr-4 font-medium text-white">Allavsoft</td>
                  <td className="py-4 pr-4"><PortalBadge>Vitalícia</PortalBadge></td>
                  <td className="py-4 pr-4 text-zinc-400">
                    {user.serviceBilling.allavsoft.valueLabel} · Sem vencimento
                  </td>
                  <td className="py-4">
                    <button type="button" onClick={() => onNavigate("service-allavsoft")} className="text-xs font-bold uppercase tracking-wider text-[#00ff9d] hover:underline">
                      Gerenciar
                    </button>
                  </td>
                </tr>
              )}
              <tr className="transition-colors hover:bg-white/[0.03]">
                <td className="py-4 pr-4 font-medium text-white">Produção Musical</td>
                <td className="py-4 pr-4">
                  {data.musicProducerDeliveries.enabled ? (
                    <PortalBadge>Ativo</PortalBadge>
                  ) : (
                    <PortalBadge variant="amber">Sem faixas</PortalBadge>
                  )}
                </td>
                <td className="py-4 pr-4 text-zinc-400">Minhas produções</td>
                <td className="py-4">
                  <button
                    type="button"
                    onClick={() => onNavigate("service-music-producer")}
                    className="text-xs font-bold uppercase tracking-wider text-[#00ff9d] hover:underline"
                  >
                    Ver faixas
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </PortalCard>

      <div className="grid gap-4 md:grid-cols-2">
        <PortalCard title="Ações rápidas">
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onNavigate("services")}
              className="flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3.5 text-xs font-bold uppercase tracking-wider text-zinc-300 transition-all hover:border-[#009739]/40 hover:text-white active:scale-[0.99]"
            >
              Ver todos os serviços
              <ArrowRight className="h-4 w-4 text-[#00ff9d]" />
            </button>
            <Link
              href={whatsappUrl("Olá! Preciso de suporte na área do cliente.")}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3.5 text-xs font-bold uppercase tracking-wider text-zinc-300 transition-all hover:border-[#009739]/40 hover:text-white active:scale-[0.99]"
            >
              Falar com suporte
              <MessageCircle className="h-4 w-4 text-[#00ff9d]" />
            </Link>
          </div>
        </PortalCard>

        <PortalCard title="Informações da conta">
          <dl className="space-y-3 text-sm">
            <div className="flex flex-col gap-1 border-b border-zinc-800 pb-2 sm:flex-row sm:justify-between sm:gap-3">
              <dt className="text-zinc-500">E-mail</dt>
              <dd className="break-all font-medium text-white">{user.email}</dd>
            </div>
            <div className="flex flex-col gap-1 border-b border-zinc-800 pb-2 sm:flex-row sm:justify-between sm:gap-3">
              <dt className="text-zinc-500">Serviços</dt>
              <dd className="break-words font-medium text-[#FFDF00]">{user.servicesLabel}</dd>
            </div>
            <div className="flex flex-col gap-1 border-b border-zinc-800 pb-2 sm:flex-row sm:justify-between sm:gap-3">
              <dt className="text-zinc-500">{hasRecurringBilling ? "Valor do VIP" : "Mensalidade"}</dt>
              <dd className="font-medium text-white">
                {hasRecurringBilling ? user.serviceBilling.poolsVip.valueLabel : "Sem mensalidade"}
              </dd>
            </div>
            <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-3">
              <dt className="text-zinc-500">WhatsApp</dt>
              <dd className="break-all font-medium text-white">{user.whatsapp}</dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={() => onNavigate("account")}
            className="mt-4 text-xs font-bold uppercase tracking-wider text-[#00ff9d] hover:underline"
          >
            Ver minha conta →
          </button>
        </PortalCard>
      </div>
    </div>
  );
}
