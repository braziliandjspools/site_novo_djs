"use client";

import { useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, FolderOpen, Music2, Sparkles } from "lucide-react";
import type { VipMusicCatalogItem } from "../../lib/vip-music-catalog";
import {
  displayFolderName,
  folderHref,
  isMonthFolderName,
  slugifyFolderName,
  sortFoldersByMonthDate,
} from "../../lib/vip-music-slugs";
import { formatStyleNameForDisplay } from "../../lib/style-display";
import { prefetchMusicasJson } from "../lib/musicas-fetch-cache";
import { GoogleDriveFolderButton } from "./GoogleDriveFolderButton";

type StyleFolderLinksProps = {
  folders: VipMusicCatalogItem[];
  slugSegments: string[];
  newFolderIds?: Set<string>;
  canOpenDrive?: boolean;
};

/** Pastas internas do catálogo (estilos, semanas e subpastas), com acesso rápido ao Drive. */
export function StyleFolderLinks({
  folders,
  slugSegments,
  newFolderIds,
  canOpenDrive = false,
}: StyleFolderLinksProps) {
  const router = useRouter();
  const monthLike =
    folders.filter((folder) => isMonthFolderName(folder.name)).length >=
    Math.max(1, Math.ceil(folders.length * 0.4));
  const ordered = useMemo(
    () => (monthLike ? sortFoldersByMonthDate(folders, true) : folders),
    [folders, monthLike],
  );
  const items = useMemo(() => {
    const newestId = ordered[0]?.id ?? null;
    return ordered.map((folder, index) => ({
      ...folder,
      index,
      isNew: Boolean(newFolderIds?.has(folder.id)) || (monthLike && folder.id === newestId),
    }));
  }, [ordered, monthLike, newFolderIds]);

  return (
    <section className="updates-folder-grid mb-6 w-full min-w-0">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">
          Pastas do Drive
        </h2>
        <span className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-0.5 text-[10px] font-semibold tabular-nums text-white/50">
          {items.length.toString().padStart(2, "0")} {items.length === 1 ? "pasta" : "pastas"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 min-[520px]:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 xl:grid-cols-5">
        {items.map((folder) => {
          const nextSegments = [...slugSegments, slugifyFolderName(folder.name)];
          const href = folderHref(nextSegments);
          const resolveSlug = nextSegments.join("/");
          const count = folder.trackCount ?? 0;
          const subfolders = folder.folderCount ?? 0;
          const hasTracks = count > 0;
          const cover = folder.coverUrl?.trim() || null;
          const label = formatStyleNameForDisplay(displayFolderName(folder.name));
          const contentLabel = hasTracks
            ? `${count.toLocaleString("pt-BR")} ${count === 1 ? "faixa" : "faixas"}`
            : subfolders > 0
              ? `${subfolders.toLocaleString("pt-BR")} ${subfolders === 1 ? "pasta" : "pastas"}`
              : "Abrir pasta";

          const warm = () => {
            prefetchMusicasJson(`/api/musicas/resolve?slug=${encodeURIComponent(resolveSlug)}`);
            router.prefetch(href);
          };

          return (
            <div
              key={folder.id}
              data-view="grid"
              style={{ animationDelay: `${Math.min(folder.index, 14) * 45}ms` }}
              className="acervo-card-cv acervo-enter updates-folder-card group relative min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111419] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-white/[0.16] hover:bg-[#161a21]"
            >
              <Link
                href={href}
                prefetch={false}
                onMouseEnter={warm}
                onPointerDown={warm}
                onFocus={warm}
                className="block p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#01ff95]/70"
              >
                <span className="relative block aspect-[16/11] overflow-hidden rounded-xl bg-[#090b0e]">
                  {cover ? (
                    <Image
                      src={cover}
                      alt=""
                      fill
                      sizes="(max-width: 520px) 44vw, (max-width: 1024px) 24vw, 220px"
                      className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                      unoptimized={cover.startsWith("/api/")}
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center bg-[linear-gradient(145deg,rgba(1,255,149,0.08),rgba(17,20,25,0.9)_55%,rgba(56,189,248,0.06))] text-white/25 transition-colors duration-200 group-hover:text-[#01ff95]/55">
                      {hasTracks ? (
                        <Music2 className="h-8 w-8" strokeWidth={1.3} />
                      ) : (
                        <FolderOpen className="h-8 w-8" strokeWidth={1.3} />
                      )}
                    </span>
                  )}
                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090b0e]/80 via-transparent to-transparent" />
                  <span className="absolute left-2 top-2 rounded-md bg-[#090b0e]/75 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white/70 backdrop-blur-sm">
                    {String(folder.index + 1).padStart(2, "0")}
                  </span>
                  {folder.isNew ? (
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-0.5 rounded-md bg-[#01ff95] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[#05100a]">
                      <Sparkles className="h-2.5 w-2.5" /> Novo
                    </span>
                  ) : null}
                  <span className="absolute bottom-2 right-2 flex h-7 w-7 translate-y-1 items-center justify-center rounded-full bg-[#01ff95] text-[#05100a] opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </span>
                <span className="block min-w-0 px-1 pb-1 pt-2.5">
                  <span className="block truncate text-[13px] font-bold leading-snug tracking-[-0.015em] text-white transition-colors duration-150 group-hover:text-[#01ff95]">
                    {label}
                  </span>
                  <span className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-white/45">
                    {hasTracks ? (
                      <Music2 className="h-3 w-3 shrink-0 text-[#01ff95]/80" />
                    ) : (
                      <FolderOpen className="h-3 w-3 shrink-0 text-white/40" />
                    )}
                    <span className="truncate tabular-nums">{contentLabel}</span>
                  </span>
                </span>
              </Link>

              {canOpenDrive ? (
                <div className="absolute right-3.5 top-3.5 z-10 opacity-90 transition-opacity duration-150 group-hover:opacity-100">
                  <GoogleDriveFolderButton
                    folderId={folder.id}
                    canAccess={canOpenDrive}
                    variant="icon"
                    title={`Abrir ${label} no Google Drive`}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
