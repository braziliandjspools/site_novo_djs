import Image from "next/image";

type AtualizacoesFolderBannerProps = {
  title: string;
  trackCount: number;
  hasMore?: boolean;
  imageUrl?: string | null;
  belowImageUrl?: string | null;
  className?: string;
};

/** Banner editorial enxuto exibido nas pastas de mês. */
export function AtualizacoesFolderBanner({
  title,
  trackCount,
  hasMore = false,
  imageUrl,
  belowImageUrl,
  className = "",
}: AtualizacoesFolderBannerProps) {
  const countLabel = `${trackCount.toLocaleString("pt-BR")}${hasMore ? "+" : ""} ${
    trackCount === 1 ? "faixa" : "faixas"
  }`;

  if (imageUrl?.trim()) {
    return (
      <div className={`relative mb-1 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111419] ${className}`}>
        <Image
          src={imageUrl.trim()}
          alt={title}
          width={1600}
          height={420}
          priority
          unoptimized
          className="h-auto w-full object-cover object-center"
        />
      </div>
    );
  }

  return (
    <div className={`relative mb-1 overflow-hidden rounded-2xl border border-white/[0.07] bg-[linear-gradient(145deg,#13171f_0%,#0d1016_65%,#0a0d11_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.045)] ${className}`}>
      <div className="relative flex min-h-[124px] flex-col justify-end px-5 py-5 sm:min-h-[148px] sm:px-7 sm:py-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#01ff95]">Atualizações</p>
        <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-4xl">
          {title}
        </h2>
        <p className="mt-1.5 text-xs font-semibold tabular-nums text-white/55 sm:text-sm">{countLabel}</p>
      </div>
      {belowImageUrl?.trim() ? (
        <div className="relative overflow-hidden border-t border-white/[0.07] bg-[#0e1116]">
          <Image
            src={belowImageUrl.trim()}
            alt="Banner Brazilian Remix Service"
            width={1600}
            height={500}
            sizes="100vw"
            unoptimized
            className="block h-auto w-full object-contain"
          />
        </div>
      ) : null}
    </div>
  );
}
