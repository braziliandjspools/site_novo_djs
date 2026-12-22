import { useEffect, useRef, useState } from "react";
import { CheckCircle2, CircleHelp, Download, Link2, Loader2 } from "lucide-react";
import { Button } from "./ui/Button";
import { Panel } from "./ui/Panel";
import { useAuth } from "../context/AuthContext";
import { useDownloadManager } from "../context/DownloadManagerContext";
import {
  importPackLink,
  previewPackLink,
  stripForcedFolderTreePrefix,
  type PackImportTarget,
  type PackPreview,
} from "../lib/api/pack-import";
import { ImportDayPicker } from "./ImportDayPicker";
import { formatApiError } from "../lib/errors";
import { useLocale } from "../i18n/LocaleContext";

const IMPORT_BLOCK = 200;
const IMPORT_BURST = 600;
const IMPORT_PAUSE_MS = 8 * 60 * 1000;

function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function ImportPackPanel({ embedded = false }: { embedded?: boolean }) {
  const { t } = useLocale();
  const { sessionToken } = useAuth();
  const { syncNow } = useDownloadManager();
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<PackPreview | null>(null);
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [queued, setQueued] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [helpOpen, setHelpOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const cancelRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleValidate() {
    if (!sessionToken) {
      setError(t("importLoginRequired"));
      return;
    }
    const trimmed = url.trim();
    if (!trimmed) {
      setError(t("importInvalidLink"));
      setPreview(null);
      return;
    }

    setValidating(true);
    setError(null);
    setSuccess(null);
    setPreview(null);
    setPickerOpen(false);
    try {
      const result = await previewPackLink(sessionToken, trimmed);
      setPreview(result);
      if ((result.dates?.length ?? 0) > 0) {
        setPickerOpen(true);
      } else if (result.trackCount === 0 && !result.hasSubfolders) {
        setError(t("importNoTracks"));
      }
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setValidating(false);
    }
  }

  useEffect(() => {
    if (!cooldownUntil) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [cooldownUntil]);

  async function waitCooldown(until: number) {
    setCooldownUntil(until);
    while (!cancelRef.current && Date.now() < until) {
      await new Promise((resolve) => window.setTimeout(resolve, 500));
    }
    setCooldownUntil(null);
  }

  async function handleImport(targets?: PackImportTarget[]) {
    if (!sessionToken || !preview || importing) return;
    cancelRef.current = false;
    setImporting(true);
    setPickerOpen(false);
    setError(null);
    setSuccess(null);
    setQueued(0);
    try {
      let offset = 0;
      let totalQueued = 0;
      let total = preview.trackCount;
      while (!cancelRef.current) {
        const result = await importPackLink(sessionToken, url.trim() || preview.slug, {
          root: preview.root === "colecoes" ? "colecoes" : "vip",
          kind: preview.kind === "artist" ? "artist" : "pack",
          offset,
          limit: IMPORT_BLOCK,
          targets,
        });
        total = result.trackCount || total;
        totalQueued += result.count;
        offset = result.nextOffset ?? offset + result.count;
        setQueued(totalQueued);
        syncNow();
        if (!result.hasMore || result.count === 0) break;
        if (totalQueued > 0 && totalQueued % IMPORT_BURST === 0) {
          await waitCooldown(Date.now() + IMPORT_PAUSE_MS);
        }
      }
      if (!cancelRef.current) {
        setSuccess(
          totalQueued === 1
            ? t("importAddedOne")
            : t("importAddedMany", { count: totalQueued }),
        );
      }
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setImporting(false);
      setCooldownUntil(null);
    }
  }

  const cooldownLeft = cooldownUntil ? Math.max(0, Math.ceil((cooldownUntil - now) / 1000)) : 0;

  const form = (
    <>
      <div className="space-y-3">
        <div>
          <label
            htmlFor="pack-link"
            className="mb-1.5 block text-[0.66rem] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]"
          >
            {t("importFolderLink")}
          </label>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="pack-link"
                type="text"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setPreview(null);
                  setSuccess(null);
                  setError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void handleValidate();
                  }
                }}
                placeholder={t("importPlaceholder")}
                className="studio-input h-9 w-full rounded-xl pl-9 pr-3 text-[0.82rem]"
              />
            </div>
            <Button
              variant="secondary"
              disabled={validating || !url.trim()}
              onClick={() => void handleValidate()}
              className="flex-shrink-0"
            >
              {validating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {t("importValidate")}
            </Button>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        {success && (
          <p className="flex items-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--accent)]">
            <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0" />
            {success}
          </p>
        )}

        {preview && (
          <div className="studio-inset rounded-xl p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{preview.folderName}</p>
                <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                  {preview.kind === "artist"
                    ? t("importArtistLabel")
                    : stripForcedFolderTreePrefix(preview.relativePath) || preview.relativePath}
                </p>
              </div>
              <div className="flex flex-shrink-0 items-center gap-1.5">
                <span className="font-mono-num rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent)]">
                  {(preview.dates?.length ?? 0) > 0
                    ? `${preview.dates?.length} ${t("importDaysLabel")}`
                    : preview.trackCountIsEstimate || preview.hasSubfolders
                      ? `${preview.subfolderCount && preview.subfolderCount > 0 ? preview.subfolderCount : preview.sampleTitles.length} ${t("importSubfoldersFound")}`
                      : `${preview.trackCount} ${preview.trackCount === 1 ? t("importTrackSingular") : t("importTrackPlural")}`}
                </span>
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-white/10 text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
                  aria-label={t("importBackupHelp")}
                  title={t("importBackupHelp")}
                >
                  <CircleHelp className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {(preview.trackCountIsEstimate || preview.hasSubfolders) && (
              <p className="mt-2 text-[0.72rem] text-[var(--text-muted)]">
                {t("importTracksCountedOnImport")}
              </p>
            )}

            {preview.sampleTitles.length > 0 && (
              <ul className="mt-3 space-y-1 border-t border-white/[0.06] pt-2.5 text-[0.74rem] text-[var(--text-secondary)]">
                {preview.sampleTitles.map((title) => (
                  <li key={title} className="truncate">
                    · {title}
                  </li>
                ))}
                {!preview.trackCountIsEstimate &&
                  preview.trackCount > preview.sampleTitles.length && (
                    <li className="text-[var(--text-muted)]">
                      ·{" "}
                      {t("importAndMore", {
                        count: preview.trackCount - preview.sampleTitles.length,
                      })}
                    </li>
                  )}
              </ul>
            )}

            {cooldownLeft > 0 && (
              <div className="mt-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-100">
                <p className="font-mono-num text-sm font-bold text-amber-200">
                  {formatCountdown(cooldownLeft)}
                </p>
                <p className="mt-1">{t("importCooldownBody")}</p>
                <p className="mt-1 text-amber-100/80">{t("importMarkOnSite")}</p>
              </div>
            )}

            {importing && queued > 0 && cooldownLeft === 0 && (
              <p className="font-mono-num mt-3 text-xs text-[var(--text-secondary)]">
                {t("importBatchProgress", { queued })}
              </p>
            )}

            <Button
              className="mt-4 w-full"
              disabled={
                importing ||
                ((preview.dates?.length ?? 0) === 0 &&
                  preview.trackCount === 0 &&
                  !preview.hasSubfolders)
              }
              onClick={() => {
                if ((preview.dates?.length ?? 0) > 0) {
                  setPickerOpen(true);
                  return;
                }
                void handleImport();
              }}
            >
              {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {(preview.dates?.length ?? 0) > 0 ? t("importChooseWhat") : t("importDownloadAll")}
            </Button>
          </div>
        )}
      </div>

      {pickerOpen && preview?.dates && preview.dates.length > 0 && sessionToken && (
        <ImportDayPicker
          token={sessionToken}
          dates={preview.dates}
          rootIsDate={preview.dates.length === 1 && preview.dates[0]?.folderId === preview.folderId}
          onClose={() => setPickerOpen(false)}
          onConfirm={(targets) => void handleImport(targets)}
        />
      )}

      {helpOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={() => setHelpOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="studio-card w-full max-w-md overflow-hidden rounded-2xl text-sm leading-relaxed text-[var(--text-secondary)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="br-stripe-thin" />
            <div className="p-5">
              <h2 className="font-display text-base font-bold text-white">{t("importBackupTitle")}</h2>
              <p className="mt-2.5 text-[0.82rem]">{t("importBackupBody")}</p>
              <a
                href="https://wa.me/5551935052274"
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex font-semibold text-[var(--accent)] transition-colors hover:underline"
              >
                WhatsApp +55 51 93505-2274
              </a>
              <Button variant="secondary" className="mt-4 w-full" onClick={() => setHelpOpen(false)}>
                OK
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (embedded) {
    return (
      <div className="studio-card rounded-2xl p-4">
        <p className="text-eyebrow text-[var(--accent)]">{t("importTitle")}</p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">{t("importPanelDesc")}</p>
        <div className="mt-3">{form}</div>
      </div>
    );
  }

  return (
    <Panel title={t("importTitle")} description={t("importPanelDesc")}>
      {form}
    </Panel>
  );
}
