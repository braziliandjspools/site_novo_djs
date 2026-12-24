"use client";

import { ArrowUpRight, MessageCircle } from "lucide-react";

const WHATSAPP_GROUP_URL = "https://chat.whatsapp.com/JD1kyYBePHp0IVc2TwNC1P";

/** Comunicado enxuto de atualizações — barra discreta estilo estúdio. */
export function AtualizacoesSyncNotice() {
  return (
    <aside
      className="mb-5 flex flex-col gap-2.5 rounded-xl border border-white/[0.07] bg-[#111419] px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] sm:flex-row sm:items-center sm:justify-between sm:px-4"
      role="status"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#01ff95]" aria-hidden />
        <p className="text-xs leading-relaxed text-white/70">
          <span className="font-semibold text-white">Comunicado BRS:</span>{" "}
          Retomando as atualizações de dezembro após a pausa de novembro. Acompanhe os envios no grupo oficial.
        </p>
      </div>
      <a
        href={WHATSAPP_GROUP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-white/85 transition-colors duration-150 hover:border-[#01ff95]/40 hover:bg-[#01ff95]/10 hover:text-[#01ff95]"
      >
        <MessageCircle className="h-3.5 w-3.5" aria-hidden />
        Grupo WhatsApp
        <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden />
      </a>
    </aside>
  );
}
