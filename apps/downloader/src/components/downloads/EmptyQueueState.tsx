import { ExternalLink, MonitorDown, WifiOff } from "lucide-react";
import { Button } from "../ui/Button";
import { openPlatform } from "../../lib/open-site";
import { useLocale } from "../../i18n/LocaleContext";

type EmptyQueueStateProps = {
  offline?: boolean;
};

export function EmptyQueueState({ offline = false }: EmptyQueueStateProps) {
  const { t } = useLocale();

  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.09] bg-[var(--bg-surface)]/50 px-6 py-12 text-center">
      <div
        className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ring-1 ${
          offline
            ? "bg-red-500/10 text-red-400 ring-red-500/20"
            : "bg-[var(--accent-soft)] text-[var(--accent)] ring-[var(--accent-border)]"
        }`}
      >
        {offline ? (
          <WifiOff className="h-6 w-6" strokeWidth={1.75} />
        ) : (
          <MonitorDown className="h-6 w-6" strokeWidth={1.75} />
        )}
      </div>
      <h2 className="font-display text-lg font-bold text-white">
        {offline ? t("homeStatConnectionOffline") : t("jobsEmptyQueue")}
      </h2>
      <p className="mt-1.5 max-w-md text-[0.82rem] leading-relaxed text-[var(--text-secondary)]">
        {offline ? t("homeOfflineWarning") : t("jobsEmptyHint")}
      </p>
      {!offline && (
        <Button className="mt-6" onClick={() => void openPlatform()}>
          <ExternalLink className="h-4 w-4" />
          {t("commonOpenPlatform")}
        </Button>
      )}
    </div>
  );
}
