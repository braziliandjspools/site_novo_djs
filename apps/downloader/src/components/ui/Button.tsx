import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--accent)] text-[#06110a] font-bold shadow-[0_6px_18px_rgba(30,215,96,0.2)] hover:bg-[var(--accent-hover)] active:scale-[0.985] disabled:hover:bg-[var(--accent)] disabled:shadow-none",
  secondary:
    "border border-white/[0.1] bg-white/[0.045] text-[var(--text-primary)] hover:border-white/[0.2] hover:bg-white/[0.08] active:scale-[0.985] disabled:opacity-50",
  ghost:
    "text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white active:scale-[0.985] disabled:opacity-50",
  danger:
    "border border-red-500/30 bg-red-500/10 text-red-300 hover:border-red-500/45 hover:bg-red-500/16 active:scale-[0.985] disabled:opacity-50",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 rounded-lg px-2.5 text-[0.76rem] gap-1.5",
  md: "h-9 rounded-xl px-3.5 text-[0.82rem] gap-2",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-semibold tracking-[-0.01em] transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-55 ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
