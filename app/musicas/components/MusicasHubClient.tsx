"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Disc3, Mic2, MonitorDown, Music2, RefreshCw, Sparkles } from "lucide-react";
import { formatStyleNameForDisplay } from "../../lib/style-display";
import { folderHref } from "../../lib/vip-music-slugs";
import {
  getContinueListening,
  getFavoriteTracks,
  subscribeFavoriteTracks,
  type ContinueListening,
  type FavoriteTrack,
} from "../lib/music-library-storage";
import { MUSICAS_HUB_BANNER_SRC } from "../lib/musicas-hero-art";
import { useMusicasLibraryHome } from "../hooks/useMusicasLibraryHome";
import { useDownloaderSync } from "./DownloaderSyncContext";
import { FavoriteTracksShelf } from "./FavoriteTracksShelf";
import { MusicLibraryQuickLinks } from "./MusicLibraryQuickLinks";
import { MusicLibraryShelf } from "./MusicLibraryTiles";
import { MusicasPageSkeleton } from "./MusicasSkeletons";
import { VipUpgradeBanner } from "../VipUpgradeGate";
import { useMusicasSession } from "./MusicasSessionContext";
import { MusicasProductionsSection } from "./MusicasProductionsSection";

export function MusicasHubClient() {
  const { authenticated, hasVip } = useMusicasSession();
  const { folders, home, loadingTree, loadingHome, error } = useMusicasLibraryHome();
  const downloaderSync = useDownloaderSync();
  const [continueItem, setContinueItem] = useState<ContinueListening | null>(null);
  const [favorites, setFavorites] = useState<FavoriteTrack[]>([]);

  useEffect(() => {
    setContinueItem(getContinueListening());
    setFavorites(getFavoriteTracks());
    const unsubscribe = subscribeFavoriteTracks(() => setFavorites(getFavoriteTracks()));
    return unsubscribe;
  }, []);

  const bootLoading = loadingTree && loadingHome && folders.length === 0 && !home;
  const downloaderOnlineCount = downloaderSync?.devices.filter((device) => device.isOnline).length ?? 0;
  const showDownloaderCard = authenticated && hasVip && Boolean(downloaderSync);
  const latestMonth = home?.priorityMonth ?? null;
  const startLinks = [
    {
      href: "/musicas/atualizacoes",
      title: "Explorar atualizações",
      description: "Veja os packs e as novidades do acervo.",
      Icon: RefreshCw,
    },
    ...(latestMonth
      ? [{
          href: folderHref([latestMonth.slug]),
          title: latestMonth.name,
          description: "Último mês adicionado ao acervo.",
          Icon: CalendarDays,
        }]
      : []),
    {
      href: "/musicas/artistas",
      title: "Buscar por artista",
      description: "Encontre faixas pelo nome do artista.",
      Icon: Mic2,
    },
    {
      href: "/como-baixar",
      title: "Conhecer o Downloader",
      description: "Organize seus downloads com o app BRS.",
      Icon: MonitorDown,
    },
  ];

  if (bootLoading) {
    return <MusicasPageSkeleton />;
  }

  return (
    <div className="w-full space-y-5 sm:space-y-8">
      <header>
        <h1 className="sr-only">Músicas</h1>
        <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111419]">
          <Image
            src={MUSICAS_HUB_BANNER_SRC}
            alt="Brazilian Remix Service"
            width={1600}
            height={420}
            priority
            unoptimized
            className="h-auto w-full object-cover object-center"
          />
        </div>
        <div className="mx-auto mt-4 max-w-3xl sm:mt-6">
          <nav aria-label="Seções do acervo" className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
            <Link
              href="/musicas/atualizacoes/"
              prefetch={false}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#01ff95] px-4 text-xs font-extrabold text-[#05100a] shadow-[0_10px_24px_-10px_rgba(1,255,149,0.55)] transition hover:bg-[#4dffb5] active:scale-[0.98] sm:min-w-[172px] sm:px-6 sm:text-sm"
            >
              <RefreshCw className="h-4 w-4 shrink-0" aria-hidden />
              Atualizações
            </Link>
            <Link
              href="/musicas/artistas"
              prefetch={false}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#111419] px-4 text-xs font-extrabold text-white/90 transition hover:border-[#01ff95]/45 hover:text-[#01ff95] active:scale-[0.98] sm:min-w-[172px] sm:px-6 sm:text-sm"
            >
              <Mic2 className="h-4 w-4 shrink-0 text-[#38bdf8]" aria-hidden />
              Artistas
            </Link>
          </nav>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-white/[0.08] pt-4 sm:mt-5 sm:gap-2 sm:pt-5">
            {home?.stats.trackCount ? <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#111419] px-2.5 py-1.5 text-[11px] font-semibold tabular-nums text-white/80 sm:px-3 sm:py-2 sm:text-xs"><Music2 className="h-3.5 w-3.5 text-[#01ff95]" />{home.stats.trackCount.toLocaleString("pt-BR")} faixas</span> : null}
            {home?.stats.packCount ? <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#111419] px-2.5 py-1.5 text-[11px] font-semibold tabular-nums text-white/80 sm:px-3 sm:py-2 sm:text-xs"><Disc3 className="h-3.5 w-3.5 text-[#38bdf8]" />{home.stats.packCount} packs</span> : null}
            <span className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold sm:px-3 sm:py-2 sm:text-xs ${hasVip ? "border-[#01ff95]/30 bg-[#01ff95]/10 text-[#01ff95]" : "border-white/[0.08] bg-[#111419] text-white/50"}`}>
              {hasVip ? "VIP ativo" : authenticated ? "Só navegação" : "Visitante"}
            </span>
            {showDownloaderCard ? (
              <span id="downloader-status" className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold sm:px-3 sm:py-2 sm:text-xs ${downloaderOnlineCount > 0 ? "border-cyan-400/30 bg-cyan-400/10 text-cyan-200" : "border-white/[0.08] bg-[#111419] text-white/50"}`}>
                <MonitorDown className="h-3.5 w-3.5" />
                {downloaderOnlineCount > 0 ? `Downloader online (${downloaderOnlineCount})` : "Downloader offline"}
                {downloaderSync && downloaderSync.totalQueueCount > 0 ? ` · ${downloaderSync.totalQueueCount} na fila` : ""}
              </span>
            ) : null}
        </div>
      </header>

      <section
        aria-labelledby="musicas-welcome-title"
        className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[linear-gradient(145deg,#13171f_0%,#0e1116_65%,#0c0f13_100%)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:p-6"
      >
        <div className="mb-4 flex items-start gap-3 sm:mb-5 sm:items-center sm:gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#01ff95]/20 bg-[#01ff95]/[0.08] text-[#01ff95] sm:h-11 sm:w-11">
            <Sparkles className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#01ff95]">Bem-vindo à BRS</p>
            <h2 id="musicas-welcome-title" className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-2xl">Vamos começar?</h2>
            <p className="mt-1 text-xs leading-relaxed text-white/55 sm:text-sm">Escolha por onde explorar: novidades, mês mais recente, artistas ou Downloader.</p>
          </div>
        </div>
        <nav aria-label="Comece a explorar" className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {startLinks.map(({ href, title, description, Icon }) => (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className="group flex min-h-[68px] min-w-0 items-center gap-3 rounded-xl border border-white/[0.07] bg-[#0a0c10]/70 px-3 py-3 transition hover:border-[#01ff95]/30 hover:bg-[#141820] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01ff95]/60 sm:min-h-[76px]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-[#01ff95] transition group-hover:bg-[#01ff95]/15">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-bold text-white">{title}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-white/45">{description}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-white/25 transition group-hover:translate-x-0.5 group-hover:text-[#01ff95]" aria-hidden />
            </Link>
          ))}
        </nav>
      </section>

      <MusicasProductionsSection />

      {authenticated && !hasVip ? <VipUpgradeBanner /> : null}
      {!authenticated ? <VipUpgradeBanner /> : null}

      {error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      ) : null}

      {home?.newsBanner ? (
        <Link
          href={home.newsBanner.href}
          prefetch={false}
          className="flex flex-col gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-[#60cdff]/20 via-[#14919b]/10 to-transparent px-4 py-4 ring-1 ring-[#60cdff]/25 transition hover:ring-[#60cdff]/40 sm:flex-row sm:items-center sm:justify-between sm:px-5"
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#60cdff]">Em alta</p>
            <p className="mt-1 text-[16px] font-bold text-white sm:text-[18px]">{home.newsBanner.title}</p>
            <p className="mt-1 text-[13px] text-white/55">{home.newsBanner.subtitle}</p>
          </div>
          <span className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#60cdff] px-4 text-[12px] font-bold text-white">
            Ouvir agora
          </span>
        </Link>
      ) : null}

      <div className="rounded-2xl border border-white/10 bg-[#101210] p-3 sm:p-4"><MusicLibraryQuickLinks /></div>

      {continueItem ? (
        <MusicLibraryShelf title="Continuar ouvindo">
          <Link
            href={continueItem.href}
            prefetch={false}
            className="group flex w-[min(100%,320px)] flex-shrink-0 items-center gap-3 rounded-xl bg-white/[0.06] p-2.5 ring-1 ring-white/10 transition hover:bg-white/[0.1]"
          >
            <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#ff6b35] to-[#9b2226] text-white shadow-lg">
              <Disc3 className="h-6 w-6" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-bold text-white">{continueItem.title}</span>
              <span className="mt-0.5 block truncate text-[12px] text-white/50">
                {continueItem.artist || formatStyleNameForDisplay(continueItem.styleName)}
              </span>
            </span>
          </Link>
        </MusicLibraryShelf>
      ) : null}


      <section id="favoritos" className="scroll-mt-24"><FavoriteTracksShelf tracks={favorites} /></section>


    </div>
  );
}
