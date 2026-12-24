import Image from "next/image";
import type { ReactNode } from "react";
import { FolderOpen, Music2, Sparkles } from "lucide-react";
import { displayFolderName, parseMonthStatus, type MonthStatus } from "../../lib/vip-music-slugs";
import { MUSICAS_HERO_BG_SRC, MUSICAS_HERO_COVER_SRC } from "../lib/musicas-hero-art";

export function monthStatusClass(status: MonthStatus) {
  if (status === "completo") return "text-[#60cdff]";
  if (status === "em-atualizacao") return "text-amber-300";
  if (status === "em-breve") return "text-zinc-500";
  return "text-zinc-600";
}

type HeroMode = "weeks" | "week-styles" | "styles" | "tracks" | "months";

type AtualizacoesMonthHeroProps = {
  folderName: string;
  itemCount: number;
  hasVip: boolean;
  mode?: HeroMode;
  coverUrl?: string | null;
  badgeActions?: ReactNode;
  /** @deprecated Preferir `actions` com botões no rodapé do hero. */
  coverAction?: ReactNode;
  actions?: ReactNode;
};

/** Hero de pasta/subpasta — mesmo painel e CTAs do hero da raiz. */
export function AtualizacoesMonthHero({
  folderName,
  itemCount,
  hasVip,
  mode = "styles",
  coverUrl,
  badgeActions,
  coverAction,
  actions,
}: AtualizacoesMonthHeroProps) {
  const title = displayFolderName(folderName);
  const { label, status } = parseMonthStatus(folderName);
  const cover = coverUrl?.trim() || MUSICAS_HERO_COVER_SRC;
  const hasFolderCover = Boolean(coverUrl?.trim());

  const eyebrow =
    mode === "weeks"
      ? "Pack do mês"
      : mode === "months"
        ? "Pack anual"
        : mode === "tracks"
          ? "Pack"
          : mode === "week-styles"
            ? "Mês"
            : "Acervo";
  const description =
    mode === "weeks"
      ? "Escolha a pasta do mês e continue até as subpastas e faixas."
      : mode === "months"
        ? "Escolha o mês (ex.: 04- ABRIL 2024) e avance para as pastas."
        : mode === "tracks"
          ? "Ouça no navegador ou envie ao BRS Downloader."
          : mode === "week-styles"
            ? "Abra uma pasta — pode ter subpastas ou MP3s diretos."
            : "Abra um estilo para ver as pastas. Pastas com músicas abrem em acordeão; o acervo inteiro não pode ser baixado de uma vez.";
  const countLabel =
    mode === "weeks"
      ? itemCount === 1
        ? "semana"
        : "semanas"
      : mode === "months"
        ? itemCount === 1
          ? "mês"
          : "meses"
        : mode === "tracks"
          ? itemCount === 1
            ? "faixa"
            : "faixas"
          : itemCount === 1
            ? "pasta"
            : "pastas";

  const countText = `${itemCount.toLocaleString("pt-BR")} ${countLabel}`;

  return (
    <section className="updates-month-hero relative mb-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#16191e]">
      <div className="h-[2px] w-full bg-gradient-to-r from-[#01ff95] via-[#60cdff]/60 to-transparent" />
      <div className="flex flex-col gap-3.5 p-3.5 sm:flex-row sm:items-center sm:gap-5 sm:p-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#0e1013] sm:h-20 sm:w-20">
          <Image
            src={cover}
            alt={title}
            fill
            priority
            className="object-cover"
            sizes="80px"
            unoptimized={cover.startsWith("/api/")}
          />
          {coverAction ? (
            <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center bg-black/70 px-1 py-1">
              {coverAction}
            </div>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#01ff95]">
              {eyebrow}
            </span>
            {label && mode === "weeks" ? (
              <span className={`text-[10px] font-bold uppercase tracking-wider ${monthStatusClass(status)}`}>
                · {label}
              </span>
            ) : null}
          </div>

          <h1 className="mt-0.5 truncate font-display text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
            {title}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-medium tabular-nums text-white/80">
              {mode === "tracks" ? (
                <Music2 className="h-3.5 w-3.5 text-[#60cdff]" aria-hidden />
              ) : (
                <FolderOpen className="h-3.5 w-3.5 text-[#60cdff]" aria-hidden />
              )}
              {countText}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-medium ${
                hasVip
                  ? "border-[#01ff95]/30 bg-[#01ff95]/10 text-[#01ff95]"
                  : "border-white/10 bg-white/[0.04] text-white/60"
              }`}
            >
              {hasVip ? <Sparkles className="h-3 w-3" aria-hidden /> : null}
              {hasVip ? "VIP ativo" : "Só navegação"}
            </span>
            {badgeActions ? <span className="inline-flex items-center gap-1.5">{badgeActions}</span> : null}
          </div>
        </div>

        {actions ? (
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            {actions}
          </div>
        ) : null}
      </div>
    </section>
  );
}
