"use client";

import { useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, FolderOpen, Music2, Sparkles } from "lucide-react";
import type { VipMusicCatalogItem } from "../../lib/vip-music-catalog";
import { displayFolderName, folderHref, isMonthFolderName, slugifyFolderName, sortFoldersByMonthDate } from "../../lib/vip-music-slugs";
import { formatStyleNameForDisplay } from "../../lib/style-display";
import { prefetchMusicasJson } from "../lib/musicas-fetch-cache";

type StyleFolderLinksProps = {
  folders: VipMusicCatalogItem[];
  slugSegments: string[];
  newFolderIds?: Set<string>;
};

/** Pastas internas do catálogo (estilos, semanas e subpastas), enxuto e rápido para cliques. */
export function StyleFolderLinks({ folders, slugSegments, newFolderIds }: StyleFolderLinksProps) {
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
    <section className="updates-folder-grid mb-5 w-full min-w-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-white/60">
          Pastas do Drive
        </h2>
        <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-white/55">
          {items.length.toString().padStart(2, "0")} {items.length === 1 ? "pasta" : "pastas"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 min-[520px]:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {items.map((folder) => {
          const nextSegments = [...slugSegments, slugifyFolderName(folder.name)];
          const href = folderHref(nextSegments);
          const resolveSlug = nextSegments.join("/");
          const count = folder.trackCount ?? 0;
          const subfolders = folder.folderCount ?? 0;
          const hasTracks = count > 0;
          const cover = folder.coverUrl?.trim() || null;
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
            <Link
              key={folder.id}
              href={href}
              prefetch={false}
              onMouseEnter={warm}
              onPointerDown={warm}
              onFocus={warm}
              className="updates-folder-card group min-w-0 rounded-xl border border-white/[0.08] bg-[#101317] p-2 transition-[border-color,background-color] duration-150 hover:border-[#01ff95]/45 hover:bg-[#171c22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01ff95]/70"
            >
              <span className="relative block aspect-[4/3] overflow-hidden rounded-lg bg-[#0b0d10]">
                {cover ? (
                  <Image
                    src={cover}
                    alt=""
                    fill
                    sizes="(max-width: 520px) 44vw, (max-width: 1024px) 24vw, 190px"
                    className="object-cover transition-opacity duration-150 group-hover:opacity-90"
                    unoptimized={cover.startsWith("/api/")}
                  />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center bg-[linear-gradient(135deg,rgba(1,255,149,0.08),rgba(96,205,255,0.06)_55%,transparent)] text-white/35">
                    {hasTracks ? (
                      <Music2 className="h-8 w-8" strokeWidth={1.3} />
                    ) : (
                      <FolderOpen className="h-8 w-8" strokeWidth={1.3} />
                    )}
                  </span>
                )}
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white/75">
                  {String(folder.index + 1).padStart(2, "0")}
                </span>
                {folder.isNew ? (
                  <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded bg-[#01ff95] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[#08120c]">
                    <Sparkles className="h-2.5 w-2.5" /> Novo
                  </span>
                ) : null}
                <span className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#01ff95] text-[#08120c] opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </span>
              <span className="block min-w-0 px-0.5 pb-0.5 pt-2">
                <span className="block truncate text-[12px] font-bold leading-snug text-white transition-colors duration-150 group-hover:text-[#01ff95] sm:text-[13px]">
                  {formatStyleNameForDisplay(displayFolderName(folder.name))}
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-white/45 sm:text-[11px]">
                  {hasTracks ? (
                    <Music2 className="h-3 w-3 shrink-0 text-[#60cdff]" />
                  ) : (
                    <FolderOpen className="h-3 w-3 shrink-0 text-[#60cdff]" />
                  )}
                  <span className="truncate">{contentLabel}</span>
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
