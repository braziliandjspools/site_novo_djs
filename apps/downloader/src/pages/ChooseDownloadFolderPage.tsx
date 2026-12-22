import { useEffect, useState } from "react";
import { CheckCircle2, FolderOpen, Loader2 } from "lucide-react";
import { Button } from "../components/ui/Button";
import { BrsLogo } from "../components/Branding/BrsLogo";
import { useDownloadManager } from "../context/DownloadManagerContext";
import {
  getDefaultDownloadDir,
  getDownloadDir,
  hasDownloadDirConfigured,
  pickDownloadDir,
  setDownloadDir,
} from "../lib/native/download";
import { useLocale } from "../i18n/LocaleContext";

type ChooseDownloadFolderPageProps = {
  onConfigured: () => void;
};

const EXAMPLE_PATH = "D:\\Brazilian Remix Service";

export function ChooseDownloadFolderPage({ onConfigured }: ChooseDownloadFolderPageProps) {
  const { t } = useLocale();
  const { syncNow } = useDownloadManager();
  const [suggestedPath, setSuggestedPath] = useState("");
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [suggested, configured] = await Promise.all([
          getDefaultDownloadDir(),
          hasDownloadDirConfigured(),
        ]);
        setSuggestedPath(suggested);
        if (configured) {
          const current = await getDownloadDir();
          setSelectedPath(current);
        }
      } catch {
        /* ignore */
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function finalizeFolder(path: string) {
    setSubmitting(true);
    setError(null);
    try {
      const saved = await getDownloadDir();
      setSelectedPath(saved || path);
      syncNow();
      onConfigured();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("folderConfirmError"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePickFolder() {
    setSubmitting(true);
    setError(null);
    try {
      const picked = await pickDownloadDir();
      if (!picked) return;
      setSelectedPath(picked);
      await finalizeFolder(picked);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("folderSelectError"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUseSuggested() {
    if (!suggestedPath) return;
    setSubmitting(true);
    setError(null);
    try {
      const saved = await setDownloadDir(suggestedPath);
      setSelectedPath(saved);
      await finalizeFolder(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("folderSuggestedError"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-atmosphere flex h-screen flex-col items-center justify-center px-6">
      <div className="studio-card w-full max-w-lg overflow-hidden rounded-2xl animate-fade-up">
        <div className="br-stripe-thin" />
        <div className="p-7 text-center">
          <BrsLogo className="mx-auto h-8 w-auto object-contain" />

          <div className="mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent-border)]">
            <FolderOpen className="h-6 w-6" strokeWidth={1.75} />
          </div>

          <h1 className="font-display mt-4 text-xl font-bold text-white">
            {t("folderChooseTitle")}
          </h1>
          <p className="mt-2 text-[0.84rem] leading-relaxed text-[var(--text-secondary)]">
            {t("folderChooseSubtitle")}
          </p>
          <p className="font-mono-num mt-1.5 text-xs text-[var(--text-muted)]">
            {t("folderExample", { path: EXAMPLE_PATH })}
          </p>

          {loading ? (
            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
              {t("folderLoadingSuggestion")}
            </div>
          ) : (
            <div className="studio-inset mt-6 rounded-xl p-4 text-left">
              <p className="text-eyebrow text-[var(--text-muted)]">{t("folderSuggested")}</p>
              <p className="font-mono-num mt-1.5 break-all text-xs text-zinc-200">{suggestedPath}</p>
              {selectedPath && (
                <div className="mt-3.5 border-t border-white/[0.06] pt-3">
                  <p className="text-eyebrow text-[var(--accent)]">{t("folderSelected")}</p>
                  <p className="font-mono-num mt-1.5 flex items-start gap-2 break-all text-xs text-white">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-[var(--accent)]" />
                    {selectedPath}
                  </p>
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Button
              disabled={submitting || !suggestedPath}
              className="h-10 flex-1"
              onClick={() => void handleUseSuggested()}
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FolderOpen className="h-4 w-4" />}
              {t("folderUseSuggested")}
            </Button>
            <Button
              variant="secondary"
              disabled={submitting}
              className="h-10 flex-1"
              onClick={() => void handlePickFolder()}
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FolderOpen className="h-4 w-4" />}
              {t("folderPickAnother")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
