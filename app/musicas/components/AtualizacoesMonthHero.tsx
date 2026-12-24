import Image from "next/image";
import type { ReactNode } from "react";
import { FolderOpen, Music2, Sparkles } from "lucide-react";
import { displayFolderName, parseMonthStatus, type MonthStatus } from "../../lib/vip-music-slugs";
import { MUSICAS_HERO_COVER_SRC } from "../lib/musicas-hero-art";

export function monthStatusClass(status: MonthStatus) {
  if (status === "completo") return "text-[#01ff95]";
  if (status === "em-atualizacao") return "text-amber-300";
  if (status === "em-breve") return "text-white/40";
  return "text-white/40";
}

type HeroMode = "weeks" | "week-styles" | "styles" | "tracks" | "months";

type AtualizacoesMonthHeroProps = {
  folderName: string;
  itemCount: number;
  hasVip: boolean;
  mode?: HeroMode;
  coverUrl?: string | null;
  badgeActions?: ReactNode;
  /** @deprecated Preferir `actions` com botões no cabeçalho. */
  coverAction?: ReactNode;
  actions?: ReactNode;
};

/** Cabeçalho moderno de pasta/subpasta em /musicas/atualizacoes/[...slug]. */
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

  const eyebrow =
    mode === "weeks"
      ? "Pack do mês"
      : mode === "months"
        ? "Pack anual"
        : mode === "tracks"
          ? "Pack de faixas"
          : mode === "week-styles"
            ? "Mês"
            : "Pasta do Drive";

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
    <section className="updates-month-hero relative mb-5 overflow-hidden rounded-2xl border border-white/[0.07] bg-[linear-gradient(145deg,#13171f_0%,#0e1116_65%,#0c0f13_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:px-6 sm:py-5">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#090b0e] shadow-[0_12px_28px_-14px_rgba(0,0,0,0.85)] sm:h-20 sm:w-20">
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
            <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center bg-black/75 px-1 py-1">
              {coverAction}
            </div>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#01ff95]">
              {eyebrow}
            </span>
            {label && mode === "weeks" ? (
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${monthStatusClass(status)}`}>
                · {label}
              </span>
            ) : null}
          </div>

          <h1 className="mt-1 truncate font-display text-xl font-extrabold tracking-[-0.03em] text-white sm:text-2xl">
            {title}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/55">
            <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-white/80">
              {mode === "tracks" ? (
                <Music2 className="h-3.5 w-3.5 text-[#01ff95]" aria-hidden />
              ) : (
                <FolderOpen className="h-3.5 w-3.5 text-white/45" aria-hidden />
              )}
              {countText}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                hasVip ? "text-[#01ff95]" : "text-white/45"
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
