import type { Metadata } from "next";
import { connection } from "next/server";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Headphones,
  Download,
  FolderTree,
  Infinity,
  KeyRound,
  Layers,
  Link2,
  ListMusic,
  Monitor,
  Play,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { Hero } from "./components/Hero";
import { AtualizacoesSyncNotice } from "./musicas/components/AtualizacoesSyncNotice";
import { HomeProductions } from "./components/HomeProductions";
import { listPublishedProductions } from "./lib/brs-productions";
import { IconBox } from "./components/IconBox";
import { SectionHeading } from "./components/SectionHeading";
import { SiteImage } from "./components/SiteImage";
import { SpotifyDjSection } from "./components/SpotifyDjSection";
import { ToolPromoSection } from "./components/ToolPromoSection";
import { getMostDownloadedTracks } from "./lib/top-downloads";
import { getDownloaderReleaseManifest } from "./lib/downloader-updates";
import { DOWNLOADER_NAME } from "./lib/branding";
import { SITE_FAQS } from "./lib/site-faqs";
import { buildPageMetadata, faqJsonLd } from "./lib/seo";
import { PLACEHOLDER } from "./lib/theme";
import { SITE_DRIVE_PLANS } from "./lib/plans";
import { JsonLd } from "./components/JsonLd";
import { Reveal } from "./components/Reveal";

const AllavsoftPlatformsMarquee = dynamic(
  () =>
    import("./components/AllavsoftPlatformsMarquee").then((m) => m.AllavsoftPlatformsMarquee),
  { ssr: true },
);
const DriveCatalog = dynamic(
  () => import("./components/DriveCatalog").then((m) => m.DriveCatalog),
  { ssr: true },
);
const PoolLogosMarquee = dynamic(
  () => import("./components/PoolLogosMarquee").then((m) => m.PoolLogosMarquee),
  { ssr: true },
);
const PoolsMarquee = dynamic(
  () => import("./components/PoolsMarquee").then((m) => m.PoolsMarquee),
  { ssr: true },
);
const TestimonialsCarousel = dynamic(
  () => import("./components/TestimonialsCarousel").then((m) => m.TestimonialsCarousel),
  { ssr: true },
);
const TopDownloadsTable = dynamic(
  () => import("./components/TopDownloadsTable").then((m) => m.TopDownloadsTable),
  { ssr: true },
);

export const metadata: Metadata = buildPageMetadata("home");

const poolHighlights = [
  {
    icon: Layers,
    title: "+315 GB",
    description:
      "Acervo VIP com mais de 315 GB de packs, edits e extended versions. Centenas de pastas e dezenas de milhares de faixas organizadas para a rotina do DJ.",
    color: "green" as const,
  },
  {
    icon: Sparkles,
    title: "739 pastas",
    description:
      "Estrutura por mês, semana e estilo para achar rápido o que precisa — funk, sertanejo, pop, eletrônico e open format com curadoria BR.",
    color: "yellow" as const,
  },
  {
    icon: RefreshCw,
    title: "+40.012 músicas",
    description:
      "Repertório amplo e atualizado com frequência. Mantenha o set em dia com novidades selecionadas para diferentes pistas e momentos.",
    color: "blue" as const,
  },
  {
    icon: ListMusic,
    title: "Organização por Gênero",
    description:
      "Conteúdo organizado por pool, gênero, data e tipo de edit para facilitar sua busca. Encontre rapidamente o que precisa e monte seus sets com mais agilidade, praticidade e organização.",
    color: "green" as const,
  },
  {
    icon: Zap,
    title: "Edits Prontos",
    description:
      "Extended, intro edits, clean e dirty versions em alta qualidade, prontos para baixar e levar direto para o seu USB. Tenha as versões certas para cada momento da pista, sem perder tempo na preparação.",
    color: "yellow" as const,
  },
  {
    icon: Users,
    title: "Comunidade de DJs",
    description:
      "Faça parte de uma comunidade de DJs que compartilha experiência, novidades e conteúdo exclusivo. Conte com suporte humano via WhatsApp e acesso à plataforma VIP com milhares de assinantes.",
    color: "blue" as const,
  },
];

const accessMethods = [
  {
    icon: Smartphone,
    title: "Site — download direto",
    text: "No celular ou no navegador: abra a plataforma VIP, navegue pelas atualizações e baixe as faixas na hora. Ideal para dispositivos móveis e acesso rápido sem instalar nada.",
    href: "/como-baixar",
    cta: "Ver o tutorial",
    accent: "green" as const,
  },
  {
    icon: Monitor,
    title: "Downloader — Windows",
    text: "No PC, use o BRS Downloader oficial: filas, pastas preservadas, sincronização com a conta e downloads em massa com mais controle. Feito para quem baixa packs inteiros no Windows.",
    href: "#downloader",
    cta: "Ver o Downloader",
    accent: "yellow" as const,
  },
];

const homeWorkflow = [
  {
    icon: Search,
    step: "01",
    title: "Descubra novidades",
    description: "Explore os acervos e navegue pelas atualizações organizadas por data.",
    action: "Ver atualizações",
    href: "/musicas/atualizacoes",
    color: "green" as const,
  },
  {
    icon: SlidersHorizontal,
    step: "02",
    title: "Refine por pool e estilo",
    description: "Combine os filtros do catálogo para chegar mais rápido às faixas que procura.",
    action: "Abrir catálogo",
    href: "/musicas/atualizacoes",
    color: "yellow" as const,
  },
  {
    icon: Play,
    step: "03",
    title: "Ouça antes de escolher",
    description: "Use os previews para conferir as músicas e decidir o que combina com seu set.",
    action: "Ouvir previews",
    href: "/musicas/atualizacoes",
    color: "blue" as const,
  },
  {
    icon: FolderTree,
    step: "04",
    title: "Baixe com organização",
    description: "Envie pastas ao BRS Downloader e mantenha os arquivos separados por data, pool e estilo.",
    action: "Conhecer o app",
    href: "#downloader",
    color: "green" as const,
  },
];

const downloaderHighlights = [
  {
    icon: ListMusic,
    title: "Fila e progresso",
    description: "Acompanhe o andamento dos downloads dentro do aplicativo.",
    color: "green" as const,
  },
  {
    icon: Link2,
    title: "Importação por link",
    description: "Cole o link de uma pasta do site para preparar o download.",
    color: "yellow" as const,
  },
  {
    icon: FolderTree,
    title: "Pastas organizadas",
    description: "Preserve a separação por data, pool e estilo no computador.",
    color: "blue" as const,
  },
  {
    icon: RefreshCw,
    title: "Conta sincronizada",
    description: "Use seu acesso VIP para conectar o app à plataforma.",
    color: "green" as const,
  },
];

const testimonials = [
  {
    name: "DJ Rafael Martins",
    role: "DJ Open Format",
    quote:
      "Com o Brazilian Remix Service ficou muito mais fácil preparar meus sets. Encontro edits, versões extended e remixes organizados sem perder horas pesquisando antes de cada evento.",
  },
  {
    name: "DJ Bruno Almeida",
    role: "DJ de Eventos & Casamentos",
    quote:
      "Antes eu perdia muito tempo procurando versões diferentes da mesma música. Hoje consigo encontrar rapidamente o que preciso e deixar meu repertório muito mais organizado para cada tipo de pista.",
  },
  {
    name: "DJ Lucas Ferreira",
    role: "DJ & Prod.",
    quote:
      "Curti bastante o acervo. Tem mt coisa organizada, vários edits e versões que eu usaria na pista. Pra quem toca direto, ajuda d+ e economiza um tempão na preparação.",
  },
  {
    name: "DJ Matheus Costa",
    role: "DJ de Eventos & Open Format",
    quote:
      "Assino principalmente pela praticidade. Sempre encontro versões boas, packs atualizados e material que realmente uso nos eventos. Virou parte da minha preparação semanal.",
  },
];

export default async function Home() {
  // The database and catalog services are available in the running app, not the build container.
  await connection();
  const topDownloads = await getMostDownloadedTracks(12).catch(() => []);
  const productions = await listPublishedProductions(12).catch(() => []);
  const downloaderRelease = getDownloaderReleaseManifest();
  const downloaderUrl =
    downloaderRelease?.downloadUrl ??
    "https://www.brazilianremixservice.com.br/downloads/BRS-Downloader_1.0.37_x64-setup.exe";
  const downloaderVersion = downloaderRelease?.version ?? "1.0.37";

  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd data={faqJsonLd(SITE_FAQS)} />
      <div className="bg-[#090b0e] px-4 pt-5 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <AtualizacoesSyncNotice className="mb-0" />
        </div>
      </div>
      <Hero />

      {/* Acesso direto às áreas mais utilizadas pelos DJs */}
      <section aria-label="Comece pela BRS" className="border-b border-white/5 bg-[#0e0e10] px-4 py-10 sm:px-6 md:py-14">
        <div className="mx-auto max-w-6xl">
          <p className="mb-4 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-500 lg:text-left">
            Comece pela BRS
          </p>
          <Reveal><div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            {[
              { href: "/musicas/atualizacoes", icon: RefreshCw, eyebrow: "Sempre em movimento", title: "Últimas atualizações", description: "Novos packs e faixas organizados para sua próxima apresentação." },
              { href: "/musicas/artistas", icon: Headphones, eyebrow: "Descubra seu som", title: "Explore artistas", description: "Encontre artistas, versões e remixes no acervo BRS." },
              { href: "#downloader", icon: Download, eyebrow: "Seu acervo no PC", title: "BRS Downloader", description: "Envie suas faixas para o computador e organize seus downloads." },
            ].map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group relative flex min-h-[4.75rem] items-center gap-3 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1db954]/12 via-[#141414] to-[#101010] p-4 transition duration-300 active:scale-[0.99] hover:border-[#1ed760]/45 hover:shadow-[0_22px_50px_-28px_rgba(29,185,84,0.85)] sm:min-h-44 sm:flex-col sm:items-start sm:gap-0 sm:p-6 [@media(hover:hover)]:hover:-translate-y-1"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#1db954]/25 bg-[#1db954]/15 text-[#1ed760] transition [@media(hover:hover)]:group-hover:scale-105 sm:mb-5">
                  <item.icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1 pr-6 sm:pr-0">
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#86efac] sm:tracking-[0.17em]">{item.eyebrow}</span>
                  <span className="mt-0.5 block font-display text-base font-extrabold text-white sm:mt-1 sm:text-lg">{item.title}</span>
                  <span className="mt-1 block text-sm leading-snug text-zinc-400 sm:mt-2 sm:max-w-sm sm:leading-relaxed">{item.description}</span>
                </span>
                <ArrowRight className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#1ed760] transition group-hover:translate-x-1 sm:right-5 sm:top-6 sm:translate-y-0" />
              </Link>
            ))}
          </div></Reveal>
        </div>
      </section>

      <section aria-labelledby="home-workflow-title" className="home-workflow border-b border-white/[0.06] bg-[#101214] px-4 py-11 sm:px-6 md:py-14">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#86efac]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1ed760]" /> Sua rotina com a BRS
              </p>
              <h2 id="home-workflow-title" className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Da busca ao próximo set
              </h2>
            </div>
            <p className="max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-right">
              Encontre, ouça e organize seu repertório em um fluxo feito para acompanhar a rotina de quem toca.
            </p>
          </div>

          <Reveal><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {homeWorkflow.map(({ icon: Icon, ...step }) => (
              <Link
                key={step.step}
                href={step.href}
                className="group home-workflow-card relative flex min-h-44 flex-col border border-white/[0.08] bg-[#151719] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#1db954]/30 hover:bg-[#191c1e] active:scale-[0.99] sm:p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className={`flex h-10 w-10 items-center justify-center border ${step.color === "green" ? "border-[#1db954]/20 bg-[#1db954]/10 text-[#86efac]" : step.color === "yellow" ? "border-[#FFDF00]/20 bg-[#FFDF00]/[0.07] text-[#FFDF00]" : "border-sky-300/20 bg-sky-300/[0.08] text-sky-200"}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-white/25">{step.step}</span>
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-white sm:text-lg">{step.title}</h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-zinc-400 sm:text-sm">{step.description}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold text-white/50 transition group-hover:text-[#86efac]">
                  {step.action}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div></Reveal>
        </div>
      </section>

      <HomeProductions productions={productions} />

      <section id="mais-baixadas" className="border-b border-white/5 bg-[#0c0c0e] px-4 py-12 sm:px-6 md:py-16">
        <div className="mx-auto max-w-5xl">
          <SectionHeading
            badge="Acervo"
            title="Veja pastas e faixas do acervo"
            subtitle="As mais baixadas em tempo real — toque na capa para ouvir sem login e conhecer o acervo."
          />
          <Reveal className="mt-10 md:mt-12">
            <TopDownloadsTable tracks={topDownloads} />
          </Reveal>
        </div>
      </section>

      <section id="pools" className="px-4 py-12 br-pattern sm:px-6 md:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            badge="Acervo VIP"
            title="Tudo que entra na preparação do set"
            subtitle="Volume, pastas e versões prontas para a rotina do DJ — o mesmo acervo da plataforma."
          />
          <Reveal><div className="mx-auto mt-10 grid max-w-md gap-4 sm:max-w-none sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 md:mt-12">
            {poolHighlights.map((item) => (
              <IconBox key={item.title} icon={item.icon} title={item.title} description={item.description} color={item.color} />
            ))}
          </div></Reveal>
        </div>
      </section>

      <section id="planos-vip" className="border-y border-white/5 bg-[#0b0b0d] px-4 py-12 sm:px-6 md:py-24">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            badge="Planos VIP"
            title="Escolha o tempo de acesso"
            subtitle="Pagamento único por período, com renovação manual no portal. Os valores são os mesmos publicados na página de planos."
          />
          <Reveal><div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4 md:mt-12">
            {SITE_DRIVE_PLANS.map((plan) => (
              <article
                key={plan.id ?? plan.name}
                className={`flex flex-col rounded-2xl border p-5 transition duration-300 hover:-translate-y-1 ${
                  plan.highlight
                    ? "card-glow border-[#1ed760]/50 bg-gradient-to-b from-[#1db954]/16 to-[#121212] shadow-[0_24px_50px_-32px_rgba(29,185,84,0.9)] xl:scale-[1.02]"
                    : "border-white/10 bg-[#141414] hover:border-white/20"
                }`}
              >
                {plan.badge ? (
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#86efac]">{plan.badge}</p>
                ) : null}
                <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-white">{plan.name}</h3>
                <p className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white">{plan.price}</p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">{plan.period}</p>
                {plan.equivalent ? <p className="mt-1 text-xs font-semibold text-[#FFDF00]">{plan.equivalent}</p> : null}
                <ul className="mt-5 flex-1 space-y-2.5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm leading-snug text-zinc-300">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1ed760]" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/plans"
                  className={`mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full px-4 py-3.5 text-sm font-bold transition active:scale-[0.98] ${
                    plan.highlight
                      ? "bg-[#1db954] text-black hover:bg-[#1ed760]"
                      : "border border-white/15 text-white hover:border-[#1ed760]/50 hover:bg-white/5"
                  }`}
                >
                  Ver planos
                </Link>
              </article>
            ))}
          </div></Reveal>
        </div>
      </section>

      {/* Curadoria — 2 colunas (texto + imagem) + marquee de pools */}
      <section id="curadoria" className="border-y border-white/5 site-section-blue py-12 md:py-20">
        <div className="mx-auto w-full px-4 sm:px-6 lg:px-10 xl:px-16">
          <div className="mb-2 flex items-center justify-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#009739]/40 bg-[#009739]/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#00B347]">
              Curadoria
            </span>
          </div>
          <div className="mb-5 flex justify-center gap-1">
            <span className="h-1 w-8 rounded-full bg-[#009739]" />
            <span className="h-1 w-8 rounded-full bg-[#FFDF00]" />
            <span className="h-1 w-8 rounded-full bg-[#002776]" />
          </div>
          <h2 className="font-display mx-auto max-w-4xl text-center text-3xl font-semibold text-white sm:text-4xl xl:text-5xl">
            Seleção pensada para a pista brasileira
          </h2>
          <ul className="mx-auto mt-5 flex max-w-3xl flex-wrap justify-center gap-2">
            {["Funk", "Sertanejo", "Pop", "Eletrônico", "House", "Dance", "Flashbacks", "Open format"].map((genre) => (
              <li
                key={genre}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-300 sm:tracking-[0.12em]"
              >
                {genre}
              </li>
            ))}
          </ul>

          {/* Imagem alinha só com o texto — título fica fora */}
          <div className="mt-6 grid items-stretch gap-6 lg:mt-8 lg:grid-cols-2 lg:gap-8 xl:gap-10">
            <div className="space-y-4 text-left text-[15px] leading-relaxed text-gray-400 sm:text-base sm:leading-7 lg:leading-8">
              <p className="text-base leading-relaxed text-zinc-200 sm:text-lg sm:leading-8">
                Um repertório criado para DJs que precisam estar preparados para diferentes públicos, estilos e
                momentos da pista. Nossa seleção reúne músicas, remixes, edits, versões extended, intros e faixas
                escolhidas com foco no que realmente funciona em eventos no Brasil.
              </p>
              <p>
                A curadoria acompanha o comportamento das pistas, os lançamentos em alta, os clássicos que continuam
                funcionando e as versões que ajudam o DJ a construir sets mais completos. Do funk ao sertanejo, do pop
                ao eletrônico, passando por house, dance, flashbacks, open format e grandes sucessos nacionais e
                internacionais, o objetivo é oferecer variedade sem transformar sua preparação em uma busca
                interminável.
              </p>
              <p>
                Também priorizamos conteúdos que facilitem a mixagem e o trabalho durante a apresentação. Versões
                estendidas, edits, intros e remixes podem ajudar na transição entre estilos, na construção de energia
                e na adaptação do repertório para diferentes tipos de evento.
              </p>
              <p>
                Tudo é organizado para que você encontre o que precisa com mais rapidez, descubra novas opções para o
                seu set e mantenha uma biblioteca atual, versátil e pronta para uso.
              </p>
              <p>
                A proposta é simples: reduzir o tempo gasto procurando música e aumentar o tempo disponível para
                preparar apresentações melhores.
              </p>
            </div>

            <div className="relative aspect-[4/5] min-h-[20rem] overflow-hidden rounded-[1.6rem] border border-white/10 bg-[#0a0a0a] shadow-[0_24px_60px_-32px_rgba(0,0,0,0.8)] sm:min-h-[24rem] lg:aspect-auto lg:min-h-full">
              <SiteImage
                src={PLACEHOLDER.curadoria}
                alt="DJ BRS — Brazilian Remix Service"
                fill
                quality={75}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 560px"
                className="object-cover object-[center_18%]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFDF00]">DJ BRS</p>
                <p className="mt-1 text-sm font-semibold text-white">Brazilian Remix Service</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 w-full md:mt-16">
          <PoolsMarquee />
        </div>
      </section>

      {/* Como baixar — só site + Downloader */}
      <section id="acesso" className="border-y border-white/5 site-section-green px-4 py-12 sm:px-6 md:py-20">
        <div className="mx-auto max-w-5xl">
          <SectionHeading
            badge="Acesso"
            title="Como você baixa o acervo"
            subtitle="Duas formas simples: no celular ou navegador, baixe direto pelo site. No Windows, use o BRS Downloader para packs e filas completas."
          />
          <div className="mt-10 grid gap-5 md:mt-12 md:grid-cols-2">
            {accessMethods.map((method) => (
              <article key={method.title} className="site-panel flex flex-col p-6 transition duration-300 hover:-translate-y-1 hover:border-[#1ed760]/35 md:p-8">
                <div
                  className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${
                    method.accent === "green"
                      ? "bg-[#009739]/15 text-[#00B347]"
                      : "bg-[#FFDF00]/15 text-[#FFDF00]"
                  }`}
                >
                  <method.icon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-xl font-semibold text-white">{method.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-zinc-400">{method.text}</p>
                {method.href.startsWith("#") ? (
                  <a
                    href={method.href}
                    className={`mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-bold transition-all active:scale-[0.98] sm:w-fit sm:justify-start ${
                      method.accent === "green"
                        ? "bg-[#009739] text-white hover:bg-[#00B347]"
                        : "border border-[#FFDF00]/50 text-[#FFDF00] hover:bg-[#FFDF00]/10"
                    }`}
                  >
                    {method.cta}
                  </a>
                ) : (
                  <Link
                    href={method.href}
                    className={`mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-bold transition-all active:scale-[0.98] sm:w-fit sm:justify-start ${
                      method.accent === "green"
                        ? "bg-[#009739] text-white hover:bg-[#00B347]"
                        : "border border-[#FFDF00]/50 text-[#FFDF00] hover:bg-[#FFDF00]/10"
                    }`}
                  >
                    {method.cta}
                  </Link>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Top Downloader */}
      <section id="downloader" className="border-b border-white/5 site-section-blue px-4 py-14 sm:px-6 md:py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            badge={DOWNLOADER_NAME}
            title="O app oficial para Windows"
            subtitle="Fila inteligente, importação por link, organização por pastas e sincronização com a plataforma VIP. Feito para DJs que baixam packs inteiros no PC."
          />

          <div className="mt-10 grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">
            <div className="site-panel overflow-hidden p-2">
              <SiteImage
                src="/api/r2/banners/brs-downloader-selecao.webp"
                alt="BRS Downloader — seleção por dia, pool e estilos"
                width={1536}
                height={1056}
                className="h-auto w-full rounded-xl object-cover"
                sizes="(max-width: 1024px) 100vw, 52vw"
                quality={82}
              />
            </div>
            <div className="space-y-4 text-left text-[15px] leading-7 text-gray-400 sm:text-base lg:leading-8">
              <h3 className="font-display text-left text-2xl font-semibold leading-tight text-white sm:text-3xl">
                Baixe organizado com o BRS Downloader
              </h3>
              <p>
                Baixe seus pools de forma rápida e organizada. O BRS Downloader foi pensado para deixar o processo rápido e organizado, principalmente para quem acompanha as novidades de vários pools e precisa manter o acervo do computador sempre em ordem.
              </p>
              <p>
                Copie o link da pasta e cole no BRS Downloader. O programa identifica as opções disponíveis e você escolhe o <strong className="font-semibold text-gray-200">dia</strong>, a <strong className="font-semibold text-gray-200">pool</strong> e os <strong className="font-semibold text-gray-200">estilos</strong> que deseja baixar. Depois, é só iniciar o download.
              </p>
              <p>
                O BRS Downloader faz toda a organização automaticamente, salvando as músicas nas pastas corretas. Assim, você baixa as novidades por pool e por dia sem precisar organizar tudo manualmente depois.
              </p>
              <p className="font-semibold text-gray-200">
                Mais praticidade. Mais organização. Menos trabalho.<br />
                BRS Downloader — sua música organizada do jeito certo.
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {downloaderHighlights.map(({ icon: Icon, ...item }) => (
              <article key={item.title} className="home-downloader-feature flex min-h-36 gap-3 border border-white/[0.08] bg-black/20 p-4 transition-colors hover:border-white/[0.16] hover:bg-white/[0.025]">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center border ${item.color === "green" ? "border-[#1db954]/20 bg-[#1db954]/10 text-[#86efac]" : item.color === "yellow" ? "border-[#FFDF00]/20 bg-[#FFDF00]/[0.07] text-[#FFDF00]" : "border-sky-300/20 bg-sky-300/[0.08] text-sky-200"}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{item.description}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <figure className="site-panel overflow-hidden p-2">
              <SiteImage
                src="/images/downloader/brs-downloader-inicio.png"
                alt="BRS Downloader — tela Início com fila, conexão e atalhos"
                width={1440}
                height={900}
                className="h-auto w-full rounded-xl object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
                quality={70}
              />
              <figcaption className="px-3 py-3 text-center text-xs uppercase tracking-[0.14em] text-zinc-500">
                Início · visão geral e importação por link
              </figcaption>
            </figure>
            <figure className="site-panel overflow-hidden p-2">
              <SiteImage
                src="/images/downloader/brs-downloader-downloads.png"
                alt="BRS Downloader — tela Downloads com filtros e organização"
                width={1440}
                height={900}
                className="h-auto w-full rounded-xl object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
                quality={70}
              />
              <figcaption className="px-3 py-3 text-center text-xs uppercase tracking-[0.14em] text-zinc-500">
                Downloads · fila, filtros e metadados
              </figcaption>
            </figure>
          </div>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 text-center sm:flex-row">
            <a
              href={downloaderUrl}
              className="site-btn site-btn-primary min-h-12 w-full sm:w-auto"
            >
              <Download className="h-4 w-4" />
              Baixar {DOWNLOADER_NAME}
            </a>
            <Link href="/musicas/atualizacoes" className="site-btn site-btn-ghost min-h-12 w-full sm:w-auto">
              Abrir plataforma
            </Link>
          </div>
          <p className="mt-4 text-center text-xs text-zinc-500">
            Windows x64 · versão {downloaderVersion} · mesmo login da conta VIP
          </p>
        </div>
      </section>

      {/* Portal de atualizações */}
      <ToolPromoSection
        id="musicas"
        badge="Plataforma VIP"
        title="Portal de atualizações online"
        description="Acesse o acervo pelo navegador: navegue por mês e estilo, ouça previews e baixe faixas direto no site — principalmente no celular. No PC Windows, combine com o BRS Downloader para packs completos."
        image={PLACEHOLDER.musicasPortal}
        imageAlt="Portal de atualizações Brazilian Remix Service"
        href="/musicas/atualizacoes"
        buttonLabel="Acessar atualizações"
        accent="green"
      />

      {/* Catálogo */}
      <section id="acervo" className="py-12 br-pattern md:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <SectionHeading
            badge="Catálogo"
            title="Pools & remix services disponíveis"
            subtitle="Explore centenas de pools, remix services e fontes de conteúdo reunidos no acervo Brazilian Remix Service. Encontre edits, remixes, extended versions e materiais de diferentes estilos, tudo organizado para facilitar sua busca e a preparação dos seus sets."
          />
        </div>

        <div className="mt-10 w-full md:mt-12">
          <PoolLogosMarquee />
        </div>

        <div className="mx-auto mt-10 max-w-5xl px-4 sm:px-6 md:mt-12">
          <DriveCatalog />
        </div>
      </section>

      <SpotifyDjSection />

      {/* Produção Musical */}
      <ToolPromoSection
        id="music-producer"
        badge="Music Producer"
        title="Sua música produzida do zero"
        description={
          <>
            <p>
              Você traz a <strong className="font-semibold text-gray-200">ideia, a história e a mensagem</strong>.
              Nós transformamos tudo em uma música criada especialmente para você — com identidade sonora, emoção e
              acabamento profissional.
            </p>
            <p>
              Da composição da letra à escolha do estilo, voz, instrumental, arranjo, mixagem e masterização, cada
              detalhe é desenvolvido sob medida. Nada de template genérico: a faixa nasce do seu briefing e fica
              pronta para tocar em festa, campanha, set ou redes sociais.
            </p>
            <p>
              Produzimos{" "}
              <strong className="font-semibold text-gray-200">
                músicas para aniversários, casamentos, empresas, escolas, eventos, jingles comerciais e políticos,
                música eletrônica, vinhetas, intros e projetos especiais
              </strong>
              . Também criamos drops, opens de DJ, trilhas para vídeo e homenagens que a família guarda pra sempre.
            </p>
            <p>
              Você não precisa entender de produção musical. Basta contar o que imagina, enviar referências (playlists,
              artistas, mood) e explicar o que deseja transmitir. Nossa equipe conduz o processo do conceito ao arquivo
              final — WAV/MP3 entregues, revisões alinhadas e acompanhamento próximo.
            </p>
            <p>
              Quer um diferencial? Podemos trabalhar{" "}
              <strong className="font-semibold text-gray-200">
                letra exclusiva, voz feminina ou masculina, clima emocional ou dancefloor
              </strong>
              , e ainda orientar distribuição digital quando o projeto pede presença no Spotify e outras plataformas.
            </p>
            <p>
              <strong className="font-semibold text-gray-200">
                Sua ideia. Sua história. Sua música — produzida do zero, com a assinatura BRS.
              </strong>
            </p>
          </>
        }
        descriptionClassName="w-full max-w-5xl text-left"
        contentMaxWidth="max-w-5xl"
        imageMaxWidth="w-full max-w-5xl"
        image={PLACEHOLDER.musicProducerHero}
        imageAlt="DJ Jéssika Luana — Produção Musical Brazilian Remix Service"
        href="/musicproducer"
        buttonLabel="Conhecer a produção musical"
        accent="green"
      />

      {/* Allavsoft */}
      <ToolPromoSection
        id="allavsoft"
        badge="Allavsoft"
        title="Licença vitalícia do Allavsoft"
        description={
          <>
            <p>
              Tenha acesso a uma ferramenta completa para facilitar seus downloads de músicas e vídeos de diferentes
              plataformas em um só lugar. O Allavsoft é uma solução prática para quem trabalha com música, vídeo,
              criação de conteúdo ou simplesmente quer organizar seus arquivos de forma mais rápida e eficiente.
            </p>
            <p>
              Com ele, você pode baixar conteúdos de plataformas como{" "}
              <strong className="font-semibold text-gray-200">Deezer, Spotify, YouTube</strong> e diversos outros
              serviços compatíveis, reunindo em um único programa várias possibilidades de download. Isso ajuda a
              economizar tempo, evita depender de várias ferramentas diferentes e deixa sua rotina muito mais simples.
            </p>
            <p>
              É uma opção interessante para DJs, produtores, criadores de conteúdo e usuários que baixam músicas e
              vídeos com frequência. O processo é simples: adquire a licença, acessa o portal do cliente, consulta o
              serial e ativa o programa — sem cobrança recorrente.
            </p>
            <p className="text-sm text-zinc-500 md:text-base">
              Use sempre de acordo com os termos de cada plataforma e apenas para conteúdos que você tenha autorização
              ou direito de baixar.
            </p>
          </>
        }
        descriptionClassName="w-full max-w-5xl text-left"
        contentMaxWidth="max-w-5xl"
        imageMaxWidth="w-full max-w-5xl"
        extras={
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <IconBox
              icon={Wallet}
              title="R$ 50,00"
              description="Pagamento único. Sem mensalidade e sem surpresa no cartão."
              color="yellow"
            />
            <IconBox
              icon={Infinity}
              title="Licença vitalícia"
              description="Um pagamento e o Allavsoft fica disponível para você continuar usando."
              color="green"
            />
            <IconBox
              icon={KeyRound}
              title="Serial no portal"
              description="Após a compra, o serial de ativação fica no portal do cliente."
              color="blue"
            />
            <IconBox
              icon={Download}
              title="Várias plataformas"
              description="Deezer, Spotify, YouTube e +1000 sites compatíveis em um só app."
              color="yellow"
            />
          </div>
        }
        image={PLACEHOLDER.allavsoft}
        imageAlt="Allavsoft"
        belowImage={
          <div className="space-y-3">
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-500">
              Compatível com Deezer, Spotify, YouTube, Vimeo e +1000 sites
            </p>
            <AllavsoftPlatformsMarquee />
          </div>
        }
        href="/allavsoft"
        buttonLabel="Comprar Allavsoft"
        accent="green"
      />

      <section className="border-y border-white/5 bg-[radial-gradient(ellipse_at_top,rgba(29,185,84,0.16),transparent_55%)] px-4 py-14 sm:px-6 md:py-20">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#86efac]">Próximo set</p>
          <h2 className="font-display mt-3 text-3xl font-semibold text-white sm:text-4xl">
            Menos tempo procurando. Mais tempo na pista.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            O mesmo acervo VIP, com packs organizados, atualizações no site e o BRS Downloader no Windows.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/plans" className="site-btn site-btn-primary min-h-12 w-full sm:w-auto">
              Ver planos VIP
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/musicas/atualizacoes" className="site-btn site-btn-ghost min-h-12 w-full sm:w-auto">
              Abrir plataforma
            </Link>
          </div>
        </Reveal>
      </section>

      {/* Depoimentos */}
      <section id="depoimentos" className="px-4 py-12 sm:px-6 md:py-24">
        <div className="mx-auto max-w-5xl">
          <SectionHeading
            badge="Depoimentos"
            title="O que dizem os DJs assinantes"
            subtitle="Veja a experiência de quem já usa o Brazilian Remix Service no dia a dia. Relatos de DJs que economizam tempo na pesquisa, encontram versões certas com mais facilidade e mantêm o repertório sempre pronto para a pista."
          />
          <Reveal className="mt-12">
            <TestimonialsCarousel testimonials={testimonials} />
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-white/5 site-section-blue px-4 py-12 sm:px-6 md:py-20">
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            badge="FAQ"
            title="Perguntas frequentes"
            subtitle="Tire suas dúvidas sobre o acervo, formas de acesso, atualizações, Allavsoft e como começar no Brazilian Remix Service."
          />
          <Reveal className="mt-12 space-y-3">
            {SITE_FAQS.map((faq) => (
              <details key={faq.q} className="group rounded-2xl border border-white/10 bg-[#161616] px-4 py-2 transition hover:border-white/20 open:border-[#1db954]/45 open:bg-[#141414]">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-[15px] font-semibold leading-snug text-white">
                  {faq.q}
                  <ChevronDown className="h-4 w-4 flex-shrink-0 text-[#FFDF00] transition-transform duration-300 group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-gray-400">{faq.a}</p>
              </details>
            ))}
          </Reveal>
        </div>
      </section>
    </div>
  );
}
