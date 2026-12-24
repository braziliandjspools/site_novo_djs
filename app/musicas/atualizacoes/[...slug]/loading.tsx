import { MusicasTracksSkeleton } from "../../components/MusicasSkeletons";

export default function AtualizacoesSlugLoading() {
  return (
    <div className="w-full animate-pulse">
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#16191e] p-2">
        <div className="h-8 w-20 rounded-lg bg-white/[0.06]" />
        <div className="h-8 w-36 rounded-lg bg-white/[0.05]" />
        <div className="h-8 w-28 rounded-lg bg-white/[0.04]" />
      </div>
      <MusicasTracksSkeleton rows={8} />
    </div>
  );
}
