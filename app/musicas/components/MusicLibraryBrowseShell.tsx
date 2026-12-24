"use client";

import type { ReactNode } from "react";
import type { AtualizacoesBrowseNavSidebarProps } from "./AtualizacoesBrowseNavSidebar";

type MusicLibraryBrowseShellProps = AtualizacoesBrowseNavSidebarProps & {
  children: ReactNode;
  /** Mantido para compatibilidade com as páginas que compõem este shell. */
  hideSidebar?: boolean;
};

/** Área de navegação do catálogo em largura total, enxuta e sem camadas pesadas. */
export function MusicLibraryBrowseShell({ children }: MusicLibraryBrowseShellProps) {
  return (
    <section className="relative min-w-0 w-full rounded-2xl border border-white/[0.06] bg-[#0d1015]/80">
      <div className="min-w-0 px-3 py-3 sm:px-4 sm:py-4 lg:px-5 lg:py-5">
        {children}
      </div>
    </section>
  );
}
