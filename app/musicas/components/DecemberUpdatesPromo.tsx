import Link from "next/link";
import { ArrowRight, CalendarDays, Mic2, MonitorDown, RefreshCw } from "lucide-react";

export function DecemberUpdatesPromo({ updatesHref = "/musicas/atualizacoes/" }: { updatesHref?: string }) {
  const actions = [
    {
      href: updatesHref,
      title: "Atualizações",
      description: "Explore as faixas do acervo BRS.",
      Icon: RefreshCw,
    },
    {
      href: "/musicas/artistas",
      title: "Artistas",
      description: "Encontre faixas pelo catálogo.",
      Icon: Mic2,
    },
    {
      href: "/como-baixar",
      title: "Downloads organizados",
      description: "Veja como usar o BRS Downloader.",
      Icon: MonitorDown,
    },
  ];

  return (
    <section
      aria-labelledby="december-updates-title"
      className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#101214] p-4 shadow-[0_18px_50px_rgba(0,0,0,0.3)] sm:p-6"
    >
      <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#60cdff]/[0.07] blur-3xl" aria-hidden />
      <div className="relative flex flex-col gap-5">
        <div className="flex items-start gap-3 sm:items-center sm:gap-4">
          <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-[#60cdff]/20 bg-[#60cdff]/[0.08] text-[#8ad4ff] sm:h-14 sm:w-14">
            <CalendarDays className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden />
          </span>
          <div className="min-w-0">
            <span className="inline-flex rounded-full border border-[#60cdff]/20 bg-[#60cdff]/[0.07] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.17em] text-[#a5e2ff] sm:text-[10px]">
              Dezembro · novas atualizações
            </span>
            <h2 id="december-updates-title" className="mt-2 text-xl font-extrabold leading-tight tracking-tight text-white sm:text-2xl">
              Dezembro chegou. Novas faixas para renovar seus sets.
            </h2>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-white/65 sm:text-sm">
              Estamos de volta com novidades para sua próxima apresentação. Explore o acervo e descubra o que entrou.
            </p>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          {actions.map(({ href, title, description, Icon }) => (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className="group flex min-h-[76px] items-center gap-3 rounded-xl border border-white/[0.09] bg-black/25 p-3 transition hover:border-[#60cdff]/25 hover:bg-[#60cdff]/[0.045]"
            >
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border border-[#60cdff]/20 bg-[#60cdff]/[0.08] text-[#8ad4ff]">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-bold text-white">{title}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-white/50">{description}</span>
              </span>
              <ArrowRight className="h-4 w-4 flex-shrink-0 text-white/35 transition group-hover:translate-x-0.5 group-hover:text-[#8ad4ff]" aria-hidden />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
