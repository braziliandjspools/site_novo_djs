"use client";

import Image from "next/image";
import { ArrowDown, Sparkles, Snowflake } from "lucide-react";
import { GoogleDriveFolderButton } from "./GoogleDriveFolderButton";

type AtualizacoesNatalBannerProps = {
  rootFolderId: string | null;
  hasVip: boolean;
  onDriveBlocked: () => void;
};

const SNOWFLAKES = [
  { left: "4%", size: 3, delay: "0s", duration: "9s", opacity: 0.55 },
  { left: "11%", size: 2, delay: "-3s", duration: "11s", opacity: 0.4 },
  { left: "19%", size: 4, delay: "-1.5s", duration: "8.5s", opacity: 0.6 },
  { left: "27%", size: 2.5, delay: "-5s", duration: "12s", opacity: 0.45 },
  { left: "35%", size: 3, delay: "-2.2s", duration: "9.5s", opacity: 0.5 },
  { left: "44%", size: 2, delay: "-6.5s", duration: "10.5s", opacity: 0.35 },
  { left: "52%", size: 3.5, delay: "-0.8s", duration: "8.8s", opacity: 0.6 },
  { left: "61%", size: 2, delay: "-4.1s", duration: "11.5s", opacity: 0.4 },
  { left: "69%", size: 3, delay: "-2.9s", duration: "9.2s", opacity: 0.55 },
  { left: "77%", size: 4, delay: "-6s", duration: "10s", opacity: 0.5 },
  { left: "84%", size: 2.5, delay: "-1.1s", duration: "8.2s", opacity: 0.45 },
  { left: "92%", size: 3, delay: "-3.7s", duration: "9.8s", opacity: 0.6 },
  { left: "15%", size: 2, delay: "-7s", duration: "13s", opacity: 0.35 },
  { left: "48%", size: 2.5, delay: "-4.8s", duration: "11.2s", opacity: 0.45 },
  { left: "73%", size: 2, delay: "-2.4s", duration: "12.5s", opacity: 0.35 },
  { left: "88%", size: 3.5, delay: "-5.3s", duration: "9.4s", opacity: 0.55 },
] as const;

/** Banner natalino enxuto e moderno com neve leve em CSS puro (GPU-only). */
export function AtualizacoesNatalBanner({
  rootFolderId,
  hasVip,
  onDriveBlocked,
}: AtualizacoesNatalBannerProps) {
  return (
    <section
      aria-label="Especial de Natal BRS Pool"
      className="relative mb-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0d12] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
    >
      {/* Fundo natalino estúdio (pinheiro nevado + luzes + vinil) */}
      <Image
        src="/images/banners/natal-atualizacoes.jpg"
        alt=""
        fill
        priority
        sizes="(max-width: 768px) 100vw, 1600px"
        className="pointer-events-none select-none object-cover object-right opacity-90"
      />
      {/* Scrim suave para máxima legibilidade do texto à esquerda */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(9,11,14,0.94)_0%,rgba(9,11,14,0.78)_48%,rgba(9,11,14,0.28)_100%)]"
        aria-hidden
      />

      {/* Neve animada leve (CSS puro, sem JS, desativada em prefers-reduced-motion) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {SNOWFLAKES.map((flake, idx) => (
          <span
            key={idx}
            className="brs-snowflake absolute -top-2 rounded-full bg-white"
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
            }}
          />
        ))}
      </div>

      {/* Conteúdo editorial */}
      <div className="relative z-10 flex flex-col gap-4 px-5 py-6 sm:px-7 sm:py-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.16em]">
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <Snowflake className="h-3.5 w-3.5" aria-hidden />
              Especial de Natal
            </span>
            <span className="text-white/25">·</span>
            <span className="inline-flex items-center gap-1 text-[#01ff95]">
              <Sparkles className="h-3 w-3" aria-hidden />
              Fim de Ano 2026
            </span>
          </div>

          <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight tracking-[-0.03em] text-white sm:text-3xl">
            Boas Festas, DJ! Packs de Natal &amp; Réveillon no ar
          </h2>

          <p className="mt-2 max-w-lg text-xs leading-relaxed text-white/65 sm:text-sm">
            Repertório atualizado para as pistas de dezembro. Ouça instantaneamente no deck ou abra a pasta inteira direto no Google Drive.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
          <GoogleDriveFolderButton
            folderId={rootFolderId}
            canAccess={hasVip && Boolean(rootFolderId)}
            label="Abrir Drive completo"
            variant="primary"
            onBlocked={onDriveBlocked}
            className="h-11 w-full px-4 text-xs sm:h-10 sm:w-auto sm:text-[13px]"
          />
          <a
            href="#acervos"
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#090b0e]/70 px-3.5 text-xs font-semibold text-white/85 backdrop-blur-md transition-colors duration-150 hover:border-white/30 hover:bg-white/10 hover:text-white active:scale-[0.98] sm:h-10 sm:w-auto"
          >
            Ver acervos
            <ArrowDown className="h-3.5 w-3.5 opacity-75" aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}
