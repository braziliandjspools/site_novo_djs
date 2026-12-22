import { useEffect, useState } from "react";
import { Download, Loader2, RefreshCw, X } from "lucide-react";
import { Button } from "./ui/Button";
import { useLocale } from "../i18n/LocaleContext";
import { APP_VERSION } from "../lib/api/config";
import { dismissUpdateModal, subscribeUpdateModal } from "../lib/update-modal";
import { openUpdateDownload, type LatestUpdateResponse } from "../lib/updater";

type LatestInfo = NonNullable<LatestUpdateResponse["latest"]>;

/** Popup centralizado quando há nova versão (login / verificar atualizações). */
export function UpdateAvailableModal() {
  const { t } = useLocale();
  const [latest, setLatest] = useState<LatestInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeUpdateModal(setLatest), []);

  if (!latest) return null;

  async function handleInstall() {
    if (!latest || busy) return;
    setBusy(true);
    setError(null);
    try {
      await openUpdateDownload(latest.downloadUrl);
      dismissUpdateModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("notificationsUpdateDownloadFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
    >
      <div className="studio-card relative w-full max-w-md overflow-hidden rounded-2xl">
        <div className="br-stripe-thin" />

        <button
          type="button"
          onClick={() => dismissUpdateModal()}
          className="absolute right-3.5 top-4 rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-white/[0.06] hover:text-white"
          aria-label={t("commonClose")}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="px-6 pb-6 pt-7">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent-border)]">
            <RefreshCw className="h-6 w-6" />
          </div>

          <h2 id="update-modal-title" className="font-display mt-4 text-center text-lg font-bold text-white">
            {t("updaterNewVersion", { version: latest.version })}
          </h2>
          <p className="font-mono-num mt-1 text-center text-xs text-[var(--text-muted)]">
            {t("updaterModalInstalled", { version: APP_VERSION })}
          </p>

          {latest.notes?.trim() ? (
            <div className="studio-inset mt-5 rounded-xl px-4 py-3">
              <p className="text-eyebrow text-[var(--text-muted)]">{t("updaterNotes")}</p>
              <p className="mt-1.5 text-[0.82rem] leading-relaxed text-zinc-300">{latest.notes.trim()}</p>
            </div>
          ) : (
            <p className="mt-4 text-center text-[0.82rem] text-[var(--text-secondary)]">
              {t("updaterDefaultBody")}
            </p>
          )}

          {error && (
            <p className="mt-4 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-center text-xs text-red-300">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => void handleInstall()}
              className="w-full sm:w-auto"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {busy ? t("settingsDownloadingUpdate") : t("notificationsDownloadUpdate")}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => dismissUpdateModal()}
              className="w-full sm:w-auto"
            >
              {t("updaterModalLater")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
