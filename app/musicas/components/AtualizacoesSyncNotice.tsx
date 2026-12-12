"use client";

import { AlertTriangle, ArrowUpRight, MessageCircle } from "lucide-react";

const WHATSAPP_GROUP_URL = "https://chat.whatsapp.com/JD1kyYBePHp0IVc2TwNC1P";

/** Comunicado de atualizações — exibido abaixo do hero do catálogo. */
export function AtualizacoesSyncNotice() {
  return (
    <aside
      className="mb-5 overflow-hidden rounded-2xl border border-[#60cdff]/20 bg-[linear-gradient(110deg,rgba(96,205,255,0.09),rgba(18,20,22,0.98)_38%,rgba(11,15,13,0.98))] shadow-[0_18px_50px_-36px_rgba(96,205,255,0.55)]"
      role="status"
    >
      <div className="h-1 w-full bg-gradient-to-r from-[#60cdff] via-[#8ad4ff] to-[#009739]" aria-hidden />
      <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:px-5 sm:py-[18px]">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-[#60cdff]/20 bg-[#60cdff]/10 text-[#8ad4ff]">
          <AlertTriangle className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8ad4ff]">Comunicado BRS</p>
          <p className="mt-1 text-sm leading-relaxed text-white/75">
            Devido a um problema de força maior, ficamos sem atualizações em novembro. Estamos voltando em dezembro com novas atualizações.
          </p>
        </div>
        <a
          href={WHATSAPP_GROUP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 flex-shrink-0 items-center justify-center gap-2 rounded-xl border border-[#60cdff]/25 bg-[#60cdff]/10 px-4 py-2.5 text-sm font-bold text-[#a5e2ff] transition hover:border-[#60cdff]/45 hover:bg-[#60cdff]/[0.16] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60cdff]/60"
        >
          <MessageCircle className="h-4 w-4" aria-hidden />
          Entrar no grupo
          <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden />
        </a>
      </div>
    </aside>
  );
}
