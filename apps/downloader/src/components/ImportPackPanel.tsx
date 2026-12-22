import { useState } from "react";
import { CheckCircle2, Download, Link2, Loader2 } from "lucide-react";
import { Button } from "./ui/Button";
import { Panel } from "./ui/Panel";
import { useAuth } from "../context/AuthContext";
import { useDownloadManager } from "../context/DownloadManagerContext";
import {
  importPackLink,
  previewPackLink,
  stripForcedFolderTreePrefix,
  type PackPreview,
} from "../lib/api/pack-import";
import { formatApiError } from "../lib/errors";
import { useLocale } from "../i18n/LocaleContext";

export function ImportPackPanel() {
  const { t } = useLocale();
  const { sessionToken } = useAuth();
  const { syncNow } = useDownloadManager();
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<PackPreview | null>(null);
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);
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
    try {
      const result = await previewPackLink(sessionToken, trimmed);
      setPreview(result);
      if (result.trackCount === 0 && !result.hasSubfolders) {
        setError(t("importNoTracks"));
      }
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setValidating(false);
    }
  }

  async function handleImport() {
    if (!sessionToken || !preview) return;
    setImporting(true);
    setError(null);
    setSuccess(null);
    try {
      const result = await importPackLink(sessionToken, url.trim() || preview.slug, {
        root: preview.root === "colecoes" ? "colecoes" : "vip",
        kind: preview.kind === "artist" ? "artist" : "pack",
      });
      setSuccess(
        result.count === 1
          ? t("importAddedOne")
          : t("importAddedMany", { count: result.count }),
      );
      syncNow();
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setImporting(false);
    }
  }

  return (
    <Panel title={t("importTitle")} description={t("importPanelDesc")}>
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
              <span className="font-mono-num flex-shrink-0 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent)]">
                {preview.trackCountIsEstimate || preview.hasSubfolders
                  ? `${preview.subfolderCount && preview.subfolderCount > 0 ? preview.subfolderCount : preview.sampleTitles.length} ${t("importSubfoldersFound")}`
                  : `${preview.trackCount} ${preview.trackCount === 1 ? t("importTrackSingular") : t("importTrackPlural")}`}
              </span>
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

            <Button
              className="mt-4 w-full"
              disabled={importing || (preview.trackCount === 0 && !preview.hasSubfolders)}
              onClick={() => void handleImport()}
            >
              {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {t("importDownloadAll")}
            </Button>
          </div>
        )}
      </div>
    </Panel>
  );
}
