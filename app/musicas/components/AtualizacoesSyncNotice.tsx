"use client";

import { ArrowUpRight, CalendarClock, MessageCircle, ShieldCheck } from "lucide-react";

const WHATSAPP_GROUP_URL = "https://chat.whatsapp.com/JD1kyYBePHp0IVc2TwNC1P";

type AtualizacoesSyncNoticeProps = {
  className?: string;
};

/** Banner oficial de pausa temporária com garantia de renovação automática e acesso ao grupo WhatsApp. */
export function AtualizacoesSyncNotice({ className = "mb-5" }: AtualizacoesSyncNoticeProps) {
  return (
    <aside
      role="status"
      aria-label="Comunicado oficial BRS"
      className={`relative overflow-hidden rounded-2xl border border-amber-400/20 bg-[linear-gradient(135deg,#191510_0%,#111419_52%,#0c1310_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_20px_50px_-32px_rgba(0,0,0,0.9)] ${className}`}
    >
      <div
        className="h-[2px] w-full bg-gradient-to-r from-amber-400 via-[#01ff95] to-transparent"
        aria-hidden
      />

      <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em]">
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden />
              Comunicado Oficial
            </span>
            <span className="text-white/25">·</span>
            <span className="text-white/55">Retorno em meados de janeiro</span>
          </div>

          <h2 className="mt-1.5 font-display text-lg font-extrabold tracking-[-0.025em] text-white sm:text-xl">
            Site e atualizações em pausa temporária
          </h2>

          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-white/70 sm:text-sm">
            Devido a motivos de força maior, o site e as atualizações estão temporariamente parados e retornam em{" "}
            <strong className="font-semibold text-white">meados de janeiro</strong>.
          </p>

          <div className="mt-3 inline-flex max-w-full items-center gap-2 rounded-xl border border-[#01ff95]/25 bg-[#01ff95]/[0.08] px-3 py-1.5 text-xs font-semibold text-[#b8ffe0]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#01ff95]" aria-hidden />
            <span>
              Todos com assinatura ativa terão o plano renovado automaticamente até{" "}
              <strong className="font-bold tabular-nums text-[#01ff95]">20/01/2027</strong>.
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:items-start lg:items-end">
          <a
            href={WHATSAPP_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#01ff95] px-4 text-xs font-bold tracking-[-0.01em] text-[#05100a] shadow-[0_1px_0_rgba(255,255,255,0.35)_inset,0_12px_28px_-12px_rgba(1,255,149,0.55)] transition-all duration-150 hover:bg-[#4dffb5] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01ff95] sm:text-[13px]"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden />
            Entrar no grupo WhatsApp
            <ArrowUpRight className="h-4 w-4 shrink-0 opacity-80" aria-hidden />
          </a>
          <span className="text-center text-[11px] text-white/45 lg:text-right">
            Receba atualizações e novidades por lá
          </span>
        </div>
      </div>
    </aside>
  );
}
