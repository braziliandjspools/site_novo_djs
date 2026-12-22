import type { ReactNode } from "react";

type PanelProps = {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function Panel({ title, description, action, children, className = "" }: PanelProps) {
  const hasHeader = Boolean(title || description || action);

  return (
    <section className={`studio-card rounded-2xl p-5 ${className}`}>
      {hasHeader && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="font-display text-[0.98rem] font-bold tracking-[-0.015em] text-white">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1 text-[0.8rem] leading-relaxed text-[var(--text-secondary)]">
                {description}
              </p>
            )}
          </div>
          {action && <div className="flex-shrink-0">{action}</div>}
        </div>
      )}
      <div className={hasHeader ? "mt-4" : undefined}>{children}</div>
    </section>
  );
}
