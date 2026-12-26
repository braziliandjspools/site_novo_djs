"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Home } from "lucide-react";
import {
  displayFolderName,
  folderHref,
  slugifyFolderName,
  sortFoldersByWeek,
} from "../../lib/vip-music-slugs";
import type { VipMusicFolder } from "../../lib/vip-music-catalog";

type NavItem = {
  href: string;
  label: string;
};

type SiblingNavItem = {
  slug: string;
  label: string;
  href: string;
};

type AtualizacoesMonthFooterNavProps = {
  monthSlug: string;
  months: VipMusicFolder[];
  /** Semanas do mês atual (quando estamos dentro de uma semana). */
  weeks?: VipMusicFolder[];
  weekSlug?: string;
  /**
   * Irmãos da pasta atual (ex.: estilos Funk/House).
   * Quando informado, prev/next navegam entre essas pastas.
   */
  siblings?: SiblingNavItem[];
  currentSiblingSlug?: string;
  /** Destino do Home — pasta pai / padrão do nível. */
  homeHref?: string;
  homeLabel?: string;
};

function navButtonClass(enabled: boolean) {
  return `inline-flex h-10 min-w-0 flex-1 basis-[calc(50%-0.25rem)] items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold tracking-[-0.01em] transition-all duration-150 sm:basis-auto sm:max-w-[240px] sm:px-4 ${
    enabled
      ? "border-white/[0.08] bg-[#111419] text-white/80 hover:border-[#01ff95]/40 hover:bg-[#161a21] hover:text-[#01ff95]"
      : "cursor-not-allowed border-white/[0.04] bg-[#0c0e12] text-white/25"
  }`;
}

function toMonthItems(months: VipMusicFolder[]) {
  return months.map((folder) => ({
    slug: slugifyFolderName(folder.name),
    label: displayFolderName(folder.name),
  }));
}

function toWeekItems(monthSlug: string, weeks: VipMusicFolder[]) {
  return sortFoldersByWeek(weeks).map((folder) => ({
    slug: slugifyFolderName(folder.name),
    label: displayFolderName(folder.name),
    href: folderHref([monthSlug, slugifyFolderName(folder.name)]),
  }));
}

export function AtualizacoesMonthFooterNav({
  monthSlug,
  months,
  weeks = [],
  weekSlug,
  siblings,
  currentSiblingSlug,
  homeHref = "/musicas/atualizacoes",
  homeLabel = "Home",
}: AtualizacoesMonthFooterNavProps) {
  const monthItems = toMonthItems(months);
  const currentMonthIndex = monthItems.findIndex((month) => month.slug === monthSlug);
  const previousMonth =
    currentMonthIndex > 0 ? monthItems[currentMonthIndex - 1] : null;
  const nextMonth =
    currentMonthIndex >= 0 && currentMonthIndex < monthItems.length - 1
      ? monthItems[currentMonthIndex + 1]
      : null;

  const weekItems = weekSlug && weeks.length > 0 ? toWeekItems(monthSlug, weeks) : [];
  const currentWeekIndex = weekItems.findIndex((week) => week.slug === weekSlug);

  let previous: NavItem | null = null;
  let next: NavItem | null = null;
  let ariaLabel = "Navegação entre meses";

  if (siblings && siblings.length > 0 && currentSiblingSlug) {
    ariaLabel = "Navegação entre pastas";
    const index = siblings.findIndex((item) => item.slug === currentSiblingSlug);
    if (index > 0) {
      previous = { href: siblings[index - 1].href, label: siblings[index - 1].label };
    }
    if (index >= 0 && index < siblings.length - 1) {
      next = { href: siblings[index + 1].href, label: siblings[index + 1].label };
    }
  } else if (weekItems.length > 0 && currentWeekIndex >= 0) {
    ariaLabel = "Navegação entre semanas e meses";
    if (currentWeekIndex > 0) {
      previous = {
        href: weekItems[currentWeekIndex - 1].href,
        label: weekItems[currentWeekIndex - 1].label,
      };
    } else if (previousMonth) {
      previous = {
        href: folderHref([previousMonth.slug]),
        label: previousMonth.label,
      };
    }

    if (currentWeekIndex < weekItems.length - 1) {
      next = {
        href: weekItems[currentWeekIndex + 1].href,
        label: weekItems[currentWeekIndex + 1].label,
      };
    } else if (nextMonth) {
      next = {
        href: folderHref([nextMonth.slug]),
        label: nextMonth.label,
      };
    }
  } else {
    if (previousMonth) {
      previous = {
        href: folderHref([previousMonth.slug]),
        label: previousMonth.label,
      };
    }
    if (nextMonth) {
      next = {
        href: folderHref([nextMonth.slug]),
        label: nextMonth.label,
      };
    }
  }

  return (
    <nav
      className="mt-8 grid grid-cols-2 gap-2 border-t border-white/[0.07] pt-6 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-2.5"
      aria-label={ariaLabel}
    >
      {previous ? (
        <Link href={previous.href} className={navButtonClass(true)} title={previous.label}>
          <ChevronLeft className="h-4 w-4 flex-shrink-0" />
          <span className="truncate">{previous.label}</span>
        </Link>
      ) : (
        <span className={navButtonClass(false)} aria-disabled="true">
          <ChevronLeft className="h-4 w-4 flex-shrink-0" />
          <span className="truncate">—</span>
        </span>
      )}

      <Link
        href={homeHref}
        className="col-span-2 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-[#01ff95]/30 bg-[#01ff95]/10 px-4 text-xs font-semibold tracking-[-0.01em] text-[#01ff95] shadow-[0_8px_24px_-10px_rgba(1,255,149,0.55)] transition-all duration-150 hover:border-[#01ff95]/60 hover:bg-[#01ff95]/20 sm:col-span-1 sm:w-auto sm:flex-shrink-0"
        title={homeLabel}
      >
        <Home className="h-3.5 w-3.5 flex-shrink-0" />
        <span>{homeLabel}</span>
      </Link>

      {next ? (
        <Link
          href={next.href}
          className={`${navButtonClass(true)} col-start-2 row-start-1 sm:col-auto sm:row-auto`}
          title={next.label}
        >
          <span className="truncate">{next.label}</span>
          <ChevronRight className="h-4 w-4 flex-shrink-0" />
        </Link>
      ) : (
        <span className={`${navButtonClass(false)} col-start-2 row-start-1 sm:col-auto sm:row-auto`} aria-disabled="true">
          <span className="truncate">—</span>
          <ChevronRight className="h-4 w-4 flex-shrink-0" />
        </span>
      )}
    </nav>
  );
}
