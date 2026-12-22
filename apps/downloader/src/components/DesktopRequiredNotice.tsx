import { Monitor, Terminal } from "lucide-react";
import { Button } from "./ui/Button";
import { BrsLogo } from "./Branding/BrsLogo";
import { isDesktopRuntime } from "../lib/native/download";
import { useLocale } from "../i18n/LocaleContext";

type DesktopRequiredNoticeProps = {
  variant?: "full" | "banner";
};

const DEV_SERVER_URL = "http://localhost:1420";

export function DesktopRequiredNotice({ variant = "full" }: DesktopRequiredNoticeProps) {
  const { t } = useLocale();

  if (isDesktopRuntime()) return null;

  if (variant === "banner") {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
        {t("desktopBanner")}
      </div>
    );
  }

  return (
    <div className="auth-atmosphere flex h-screen flex-col items-center justify-center px-6 text-center">
      <div className="studio-card w-full max-w-lg overflow-hidden rounded-2xl">
        <div className="br-stripe-thin" />
        <div className="p-7">
          <BrsLogo className="mx-auto mb-6 h-9 w-auto object-contain" />
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/12 text-amber-400 ring-1 ring-amber-500/25">
            <Monitor className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <h1 className="font-display text-xl font-bold text-white">{t("desktopRequiredTitle")}</h1>
          <p className="mt-2.5 text-[0.84rem] leading-relaxed text-[var(--text-secondary)]">
            {t("desktopBrowserExplain", { url: DEV_SERVER_URL })}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
            {t("desktopCloseTabHint")}
          </p>
          <div className="studio-inset mt-6 rounded-xl p-4 text-left">
            <p className="text-eyebrow flex items-center gap-2 text-[var(--text-muted)]">
              <Terminal className="h-3.5 w-3.5" />
              {t("desktopTerminalLabel")}
            </p>
            <pre className="font-mono-num mt-2.5 overflow-x-auto rounded-lg bg-black/70 px-3.5 py-2.5 text-xs text-[var(--accent)]">
              npm run downloader:dev
            </pre>
          </div>
          <Button
            variant="secondary"
            className="mt-6 w-full"
            onClick={() => {
              window.location.reload();
            }}
          >
            {t("desktopOpenDesktop")}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function useIsDesktopApp() {
  return isDesktopRuntime();
}
