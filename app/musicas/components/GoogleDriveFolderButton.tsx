"use client";

import { ArrowUpRight, HardDrive } from "lucide-react";
import { googleDriveFolderUrl } from "../lib/drive-folder-url";

type GoogleDriveFolderButtonProps = {
  folderId: string | null | undefined;
  canAccess: boolean;
  label?: string;
  title?: string;
  variant?: "primary" | "subtle" | "icon";
  className?: string;
  onBlocked?: () => void;
};

/**
 * Botão/link preferencial para abrir a pasta inteira diretamente no Google Drive.
 * Mantém o controle de acesso VIP sem expor o link para quem não possui plano.
 */
export function GoogleDriveFolderButton({
  folderId,
  canAccess,
  label = "Abrir pasta no Drive",
  title,
  variant = "primary",
  className = "",
  onBlocked,
}: GoogleDriveFolderButtonProps) {
  const driveUrl = canAccess ? googleDriveFolderUrl(folderId) : null;
  const resolvedTitle =
    title ?? (canAccess ? `${label} (Google Drive)` : "Plano VIP necessário para abrir a pasta no Google Drive");

  const baseClass =
    variant === "icon"
      ? "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#090b0e]/85 text-white/80 backdrop-blur-md transition-all duration-150 hover:border-[#01ff95]/50 hover:bg-[#01ff95] hover:text-[#06110b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01ff95]"
      : variant === "subtle"
        ? "inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#01ff95]/30 bg-[#01ff95]/10 px-3 text-xs font-semibold text-[#01ff95] transition-all duration-150 hover:border-[#01ff95]/60 hover:bg-[#01ff95]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01ff95]"
        : "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#01ff95] px-3.5 text-xs font-bold tracking-[-0.01em] text-[#05100a] shadow-[0_1px_0_rgba(255,255,255,0.35)_inset,0_10px_24px_-12px_rgba(1,255,149,0.55)] transition-all duration-150 hover:bg-[#4dffb5] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01ff95]";

  const content =
    variant === "icon" ? (
      <HardDrive className="h-3.5 w-3.5" aria-hidden />
    ) : (
      <>
        <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="truncate">{label}</span>
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden />
      </>
    );

  if (driveUrl) {
    return (
      <a
        href={driveUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={resolvedTitle}
        aria-label={resolvedTitle}
        className={`${baseClass} ${className}`.trim()}
      >
        {content}
      </a>
    );
  }

  if (!onBlocked) return null;

  return (
    <button
      type="button"
      onClick={onBlocked}
      title={resolvedTitle}
      aria-label={resolvedTitle}
      className={`${baseClass} ${className}`.trim()}
    >
      {content}
    </button>
  );
}
