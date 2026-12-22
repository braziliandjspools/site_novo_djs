import { useEffect, useState } from "react";
import {
  ChevronDown,
  Download,
  ExternalLink,
  FolderOpen,
  Gauge,
  Info,
  Loader2,
  LogOut,
  MessageCircle,
  SlidersHorizontal,
  User,
} from "lucide-react";
import { Panel } from "../components/ui/Panel";
import { Button } from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import {
  APP_VERSION,
  DEFAULT_API_BASE_URL,
  normalizeApiBaseUrl,
  setCachedApiBaseUrl,
} from "../lib/api/config";
import { APP_CHANGELOG, APP_CORE_VERSION, RUSTC_VERSION, WEBUI_VERSION } from "../lib/app-info";
import { checkForAppUpdates, openUpdateDownload } from "../lib/updater";
import { openPlatform } from "../lib/open-site";
import {
  BP_MUSICAS_URL,
  BP_PRIVACY_CONDUCT_URL,
  BP_PRIVACY_COOKIES_URL,
  BP_PRIVACY_DOWNLOADER_URL,
  supportWhatsAppUrl,
} from "../lib/site";
import { downloadManager } from "../lib/download/download-manager";
import { notificationManager } from "../lib/notifications/notification-manager";
import {
  getAppPreferences,
  setAppPreferences,
  DEFAULT_PREFERENCES,
  type AppPreferences,
  type ExistingFileBehavior,
  type SpeedLimitMode,
} from "../lib/native/app-preferences";
import {
  getDownloadDir,
  hasDownloadDirConfigured,
  openDownloadDir,
  pickDownloadDir,
} from "../lib/native/download";
import { useLocale, type MessageKey } from "../i18n/LocaleContext";
import { LanguagePicker } from "../i18n/LanguagePicker";
import { useToast } from "../components/ui/Toast";

type SettingsTab = "general" | "downloads" | "network" | "about";

const SETTINGS_TABS: {
  id: SettingsTab;
  labelKey: MessageKey;
  icon: typeof SlidersHorizontal;
}[] = [
  { id: "general", labelKey: "settingsTabGeneral", icon: SlidersHorizontal },
  { id: "downloads", labelKey: "settingsTabDownloads", icon: FolderOpen },
  { id: "network", labelKey: "settingsTabNetwork", icon: Gauge },
  { id: "about", labelKey: "settingsTabAbout", icon: Info },
];

const EXISTING_FILE_OPTIONS: {
  value: ExistingFileBehavior;
  labelKey: MessageKey;
  descriptionKey: MessageKey;
}[] = [
  {
    value: "ignore",
    labelKey: "settingsExistingIgnore",
    descriptionKey: "settingsExistingIgnoreDesc",
  },
  {
    value: "ask",
    labelKey: "settingsExistingAsk",
    descriptionKey: "settingsExistingAskDesc",
  },
  {
    value: "rename",
    labelKey: "settingsExistingRename",
    descriptionKey: "settingsExistingRenameDesc",
  },
  {
    value: "replace",
    labelKey: "settingsExistingReplace",
    descriptionKey: "settingsExistingReplaceDesc",
  },
];

function PreferenceSwitch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="studio-inset flex items-center justify-between gap-4 rounded-xl px-4 py-3 transition-colors hover:border-white/[0.12]">
      <div className="min-w-0">
        <p className="text-[0.86rem] font-semibold text-white">{label}</p>
        <p className="mt-0.5 text-[0.76rem] leading-relaxed text-[var(--text-muted)]">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full border transition-colors ${
          checked
            ? "border-[var(--accent)] bg-[var(--accent)]"
            : "border-white/15 bg-white/[0.08]"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full transition-transform ${
            checked ? "translate-x-5.5 bg-[#06110a]" : "translate-x-1 bg-zinc-300"
          }`}
        />
      </button>
    </div>
  );
}

function OneSignalSettingsPanel() {
  const { t } = useLocale();
  const { showToast } = useToast();
  const [state, setState] = useState<
    "loading" | "unavailable" | "subscribed" | "unsubscribed" | "denied"
  >("loading");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const { initDownloaderOneSignal, oneSignalPushState } = await import("../lib/onesignal");
      await initDownloaderOneSignal();
      if (!cancelled) setState(oneSignalPushState());
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function activate() {
    setBusy(true);
    try {
      const { requestOneSignalPush, oneSignalPushState } = await import("../lib/onesignal");
      const ok = await requestOneSignalPush();
      setState(oneSignalPushState());
      showToast(
        ok ? t("settingsOneSignalOn") : t("settingsOneSignalUnavailable"),
        ok ? "success" : "warning",
      );
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      const { optOutOneSignalPush, oneSignalPushState } = await import("../lib/onesignal");
      await optOutOneSignalPush();
      setState(oneSignalPushState());
      showToast(t("settingsOneSignalOff"), "info");
    } finally {
      setBusy(false);
    }
  }

  const statusLabel =
    state === "subscribed"
      ? t("settingsOneSignalOn")
      : state === "denied"
        ? t("settingsOneSignalDenied")
        : state === "unavailable"
          ? t("settingsOneSignalUnavailable")
          : t("settingsOneSignalOff");

  return (
    <Panel title={t("settingsOneSignalPush")} description={t("settingsOneSignalPushDesc")}>
      <div className="studio-inset flex flex-col gap-3 rounded-xl px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
          <span
            className={`h-2 w-2 rounded-full ${
              state === "subscribed"
                ? "bg-[var(--accent)]"
                : state === "denied"
                  ? "bg-red-400"
                  : "bg-zinc-500"
            }`}
            aria-hidden
          />
          <span>{statusLabel}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {state === "subscribed" ? (
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => void disable()}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {t("settingsOneSignalDisable")}
            </Button>
          ) : (
            <Button
              size="sm"
              disabled={busy || state === "unavailable" || state === "loading"}
              onClick={() => void activate()}
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {t("settingsOneSignalActivate")}
            </Button>
          )}
        </div>
      </div>
    </Panel>
  );
}

export function SettingsPage() {
  const { t, locale, setLocale } = useLocale();
  const { user, device, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [downloadDir, setDownloadDir] = useState<string>("");
  const [loadingDir, setLoadingDir] = useState(true);
  const [dirError, setDirError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<AppPreferences>(DEFAULT_PREFERENCES);
  const [prefsError, setPrefsError] = useState<string | null>(null);
  const [customMbpsDraft, setCustomMbpsDraft] = useState("3");
  const [updateBusy, setUpdateBusy] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const [latestDownloadUrl, setLatestDownloadUrl] = useState<string | null>(null);
  const [showAllChangelog, setShowAllChangelog] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [configured, loadedPrefs] = await Promise.all([
          hasDownloadDirConfigured(),
          getAppPreferences(),
        ]);
        setPrefs(loadedPrefs);
        setCustomMbpsDraft(String(loadedPrefs.speedLimitCustomMbps ?? 3));
        if (!configured) {
          setDownloadDir("");
          return;
        }
        const dir = await getDownloadDir();
        setDownloadDir(dir);
      } catch (error) {
        setDirError(error instanceof Error ? error.message : t("settingsFolderLoadError"));
      } finally {
        setLoadingDir(false);
      }
    })();
  }, []);

  async function updatePreference(patch: Partial<AppPreferences>) {
    setPrefsError(null);
    const previous = prefs;
    const next = { ...prefs, ...patch };
    if (patch.maxConcurrentDownloads != null) {
      next.maxConcurrentDownloads = Math.min(
        10,
        Math.max(1, Math.round(Number(patch.maxConcurrentDownloads) || 3)),
      );
    }
    setPrefs(next);
    try {
      const saved = await setAppPreferences(next);
      setPrefs(saved);
      downloadManager.setAutoDownload(saved.autoDownload);
      downloadManager.setSchedulePreferences(saved);
      downloadManager.setZipCompressDownloads(saved.zipCompressDownloads);
      if (patch.maxConcurrentDownloads != null) {
        downloadManager.setMaxConcurrency(saved.maxConcurrentDownloads);
      }
      notificationManager.setEnabled(saved.showNotifications);
    } catch (error) {
      setPrefs(previous);
      setPrefsError(error instanceof Error ? error.message : t("settingsSaveError"));
    }
  }

  async function handlePickFolder() {
    setDirError(null);
    try {
      const picked = await pickDownloadDir();
      if (picked) {
        setDownloadDir(picked);
        void downloadManager.refreshDiskSpace();
      }
    } catch (error) {
      setDirError(error instanceof Error ? error.message : t("settingsFolderChangeError"));
    }
  }

  async function handleOpenFolder() {
    setDirError(null);
    try {
      await openDownloadDir();
    } catch (error) {
      setDirError(error instanceof Error ? error.message : t("settingsFolderOpenError"));
    }
  }

  async function handleSpeedLimitMode(mode: SpeedLimitMode) {
    if (mode === "custom") {
      const parsed = Number(customMbpsDraft.replace(",", "."));
      const speedLimitCustomMbps =
        Number.isFinite(parsed) && parsed > 0 ? parsed : prefs.speedLimitCustomMbps;
      setCustomMbpsDraft(String(speedLimitCustomMbps));
      await updatePreference({ speedLimitMode: "custom", speedLimitCustomMbps });
      return;
    }
    await updatePreference({ speedLimitMode: mode });
  }

  async function commitCustomMbps() {
    const parsed = Number(customMbpsDraft.replace(",", "."));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setCustomMbpsDraft(String(prefs.speedLimitCustomMbps));
      return;
    }
    const speedLimitCustomMbps = Math.min(1000, Math.max(0.1, parsed));
    setCustomMbpsDraft(String(speedLimitCustomMbps));
    await updatePreference({ speedLimitMode: "custom", speedLimitCustomMbps });
  }

  const speedLimitOptions: { value: SpeedLimitMode; label: string }[] = [
    { value: "unlimited", label: t("settingsSpeedUnlimited") },
    { value: "1", label: "1 MB/s" },
    { value: "2", label: "2 MB/s" },
    { value: "5", label: "5 MB/s" },
    { value: "10", label: "10 MB/s" },
    { value: "20", label: "20 MB/s" },
    { value: "custom", label: t("settingsSpeedCustom") },
  ];

  const visibleChangelog = showAllChangelog ? APP_CHANGELOG : APP_CHANGELOG.slice(0, 4);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      {/* Category Tabs */}
      <div
        role="tablist"
        aria-label={t("pagesSettingsTitle")}
        className="flex flex-wrap gap-1 rounded-2xl border border-white/[0.06] bg-[var(--bg-chrome)] p-1.5"
      >
        {SETTINGS_TABS.map(({ id, labelKey, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(id)}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-[0.82rem] font-semibold transition-colors ${
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent-border)]"
                  : "text-[var(--text-secondary)] hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              <span className="truncate">{t(labelKey)}</span>
            </button>
          );
        })}
      </div>

      {prefsError && (
        <p className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {prefsError}
        </p>
      )}

      {/* TAB 1: GENERAL */}
      {activeTab === "general" && (
        <div className="flex flex-col gap-4 animate-fade-up">
          <Panel
            title={t("settingsAccount")}
            description={t("settingsAccountDesc")}
            action={
              <Button variant="ghost" size="sm" onClick={() => void logout()}>
                <LogOut className="h-3.5 w-3.5" />
                {t("settingsLogout")}
              </Button>
            }
          >
            <div className="studio-inset flex items-center gap-3.5 rounded-xl p-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent-border)]">
                <User className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">{user?.name}</p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {t("settingsPlan", { plan: user?.plan ?? "—" })}
                </p>
                {device && (
                  <p className="font-mono-num mt-1 truncate text-[0.72rem] text-[var(--text-muted)]">
                    {t("settingsDevice", {
                      name: device.deviceName,
                      platform: device.platformLabel,
                    })}
                  </p>
                )}
              </div>
            </div>
          </Panel>

          <Panel title={t("settingsLanguage")} description={t("settingsLanguageDesc")}>
            <div className="studio-inset flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
              <div className="min-w-0">
                <p className="text-[0.86rem] font-semibold text-white">{t("languageCurrent")}</p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">{t("settingsLanguageHint")}</p>
              </div>
              <LanguagePicker
                value={locale}
                onChange={(next) => void setLocale(next)}
                variant="select"
                className="flex-shrink-0"
              />
            </div>
          </Panel>

          <Panel title={t("settingsWindows")} description={t("settingsWindowsDesc")}>
            <div className="space-y-2">
              <PreferenceSwitch
                label={t("settingsStartWithWindows")}
                description={t("settingsStartWithWindowsDesc")}
                checked={prefs.startWithWindows}
                onChange={(checked) => void updatePreference({ startWithWindows: checked })}
              />
              <PreferenceSwitch
                label={t("settingsMinimizeToTray")}
                description={t("settingsMinimizeToTrayDesc")}
                checked={prefs.minimizeToTray}
                onChange={(checked) => void updatePreference({ minimizeToTray: checked })}
              />
              <PreferenceSwitch
                label={t("settingsShowNotifications")}
                description={t("settingsShowNotificationsDesc")}
                checked={prefs.showNotifications}
                onChange={(checked) => void updatePreference({ showNotifications: checked })}
              />
              <PreferenceSwitch
                label={t("settingsCheckUpdates")}
                description={t("settingsCheckUpdatesDesc")}
                checked={prefs.checkAppUpdates}
                onChange={(checked) => void updatePreference({ checkAppUpdates: checked })}
              />
            </div>
          </Panel>

          <OneSignalSettingsPanel />
        </div>
      )}

      {/* TAB 2: DOWNLOADS */}
      {activeTab === "downloads" && (
        <div className="flex flex-col gap-4 animate-fade-up">
          <Panel
            title={t("settingsDownloadFolder")}
            description={t("settingsDownloadFolderDesc")}
            action={
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => void handlePickFolder()}>
                  {t("settingsPickFolder")}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={!downloadDir}
                  onClick={() => void handleOpenFolder()}
                >
                  <FolderOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {t("settingsOpenFolder")}
                </Button>
              </div>
            }
          >
            <div className="studio-inset flex items-center gap-3 rounded-xl px-4 py-3.5">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-[var(--accent)]">
                <FolderOpen className="h-4 w-4" />
              </div>
              <p className="font-mono-num min-w-0 flex-1 break-all text-xs font-medium text-zinc-200">
                {loadingDir
                  ? t("commonLoading")
                  : downloadDir || t("settingsFolderNotSet")}
              </p>
            </div>
            {dirError && <p className="mt-2.5 text-xs text-red-300">{dirError}</p>}
          </Panel>

          <Panel title={t("settingsDownloads")} description={t("settingsDownloadsDesc")}>
            <div className="space-y-3">
              <div className="studio-inset rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[0.86rem] font-semibold text-white">
                      {t("settingsConcurrency")}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
                      {t("settingsConcurrencyDesc")}
                    </p>
                  </div>
                  <span className="font-mono-num flex-shrink-0 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 text-sm font-bold text-[var(--accent)]">
                    {prefs.maxConcurrentDownloads}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={prefs.maxConcurrentDownloads}
                  onChange={(event) => {
                    const maxConcurrentDownloads = Number(event.target.value);
                    setPrefs((current) => ({ ...current, maxConcurrentDownloads }));
                  }}
                  onMouseUp={(event) => {
                    void updatePreference({
                      maxConcurrentDownloads: Number(event.currentTarget.value),
                    });
                  }}
                  onTouchEnd={(event) => {
                    void updatePreference({
                      maxConcurrentDownloads: Number(event.currentTarget.value),
                    });
                  }}
                  onKeyUp={(event) => {
                    if (
                      event.key === "ArrowLeft" ||
                      event.key === "ArrowRight" ||
                      event.key === "Home" ||
                      event.key === "End"
                    ) {
                      void updatePreference({
                        maxConcurrentDownloads: Number(event.currentTarget.value),
                      });
                    }
                  }}
                  className="mt-4 w-full accent-[var(--accent)]"
                  aria-label={t("settingsConcurrency")}
                />
                <div className="font-mono-num mt-1.5 flex justify-between text-[0.68rem] text-[var(--text-muted)]">
                  <span>1</span>
                  <span>5</span>
                  <span>10</span>
                </div>
              </div>

              <PreferenceSwitch
                label={t("settingsAutoDownload")}
                description={t("settingsAutoDownloadDesc")}
                checked={prefs.autoDownload}
                onChange={(checked) => void updatePreference({ autoDownload: checked })}
              />
            </div>
          </Panel>

          <Panel title={t("settingsOrganization")} description={t("settingsOrganizationDesc")}>
            <div className="space-y-3">
              <PreferenceSwitch
                label={t("settingsPreserveStructure")}
                description={t("settingsPreserveStructureDesc")}
                checked={prefs.preserveFolderStructure}
                onChange={(checked) => void updatePreference({ preserveFolderStructure: checked })}
              />

              <div className="space-y-2">
                <PreferenceSwitch
                  label={t("settingsZipCompress")}
                  description={t("settingsZipCompressDesc")}
                  checked={prefs.zipCompressDownloads}
                  onChange={(checked) => void updatePreference({ zipCompressDownloads: checked })}
                />
                <div className="flex items-start gap-2 rounded-xl border border-white/[0.05] bg-black/25 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden />
                  <span>{t("settingsZipHint")}</span>
                </div>
              </div>

              <div className="studio-inset rounded-xl p-4">
                <p className="text-[0.86rem] font-semibold text-white">
                  {t("settingsExistingFile")}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {t("settingsExistingFileDesc")}
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {EXISTING_FILE_OPTIONS.map((option) => {
                    const active = prefs.existingFileBehavior === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => void updatePreference({ existingFileBehavior: option.value })}
                        className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                          active
                            ? "border-[var(--accent-border)] bg-[var(--accent-soft)]"
                            : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.15] hover:bg-white/[0.05]"
                        }`}
                      >
                        <p className={`text-sm font-semibold ${active ? "text-[var(--accent)]" : "text-white"}`}>
                          {t(option.labelKey)}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {t(option.descriptionKey)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 3: NETWORK & SCHEDULE */}
      {activeTab === "network" && (
        <div className="flex flex-col gap-4 animate-fade-up">
          <Panel title={t("settingsNetwork")} description={t("settingsNetworkDesc")}>
            <p className="text-eyebrow mb-2.5 text-[var(--text-muted)]">{t("settingsSpeedLimit")}</p>
            <div className="flex flex-wrap gap-2">
              {speedLimitOptions.map((option) => {
                const active = prefs.speedLimitMode === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => void handleSpeedLimitMode(option.value)}
                    className={`font-mono-num rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-white/[0.08] bg-black/30 text-[var(--text-secondary)] hover:border-white/[0.16] hover:text-white"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {prefs.speedLimitMode === "custom" && (
              <div className="mt-4">
                <label
                  htmlFor="speedLimitCustomMbps"
                  className="text-eyebrow mb-1.5 block text-[var(--text-muted)]"
                >
                  {t("settingsSpeedCustomLabel")}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="speedLimitCustomMbps"
                    type="number"
                    min={0.1}
                    max={1000}
                    step={0.1}
                    inputMode="decimal"
                    value={customMbpsDraft}
                    onChange={(event) => setCustomMbpsDraft(event.target.value)}
                    onBlur={() => void commitCustomMbps()}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.currentTarget.blur();
                      }
                    }}
                    className="studio-input font-mono-num h-9 w-32 rounded-xl px-3 text-sm"
                  />
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">MB/s</span>
                </div>
              </div>
            )}

            <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
              {t("settingsSpeedHint")}
            </p>
          </Panel>

          <Panel title={t("settingsScheduleEnabled")} description={t("settingsScheduleEnabledDesc")}>
            <div className="space-y-3">
              <PreferenceSwitch
                label={t("settingsScheduleEnabled")}
                description={t("settingsScheduleEnabledDesc")}
                checked={prefs.scheduleEnabled}
                onChange={(checked) => void updatePreference({ scheduleEnabled: checked })}
              />

              {prefs.scheduleEnabled && (
                <div className="studio-inset rounded-xl p-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="scheduleStart"
                        className="text-eyebrow mb-1.5 block text-[var(--text-muted)]"
                      >
                        {t("settingsScheduleStart")}
                      </label>
                      <input
                        id="scheduleStart"
                        type="time"
                        value={prefs.scheduleStart}
                        onChange={(event) => {
                          const scheduleStart = event.target.value || prefs.scheduleStart;
                          setPrefs((current) => ({ ...current, scheduleStart }));
                        }}
                        onBlur={(event) => {
                          void updatePreference({
                            scheduleStart: event.target.value || "00:00",
                          });
                        }}
                        className="studio-input font-mono-num h-9 w-full rounded-xl px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="scheduleEnd"
                        className="text-eyebrow mb-1.5 block text-[var(--text-muted)]"
                      >
                        {t("settingsScheduleEnd")}
                      </label>
                      <input
                        id="scheduleEnd"
                        type="time"
                        value={prefs.scheduleEnd}
                        onChange={(event) => {
                          const scheduleEnd = event.target.value || prefs.scheduleEnd;
                          setPrefs((current) => ({ ...current, scheduleEnd }));
                        }}
                        onBlur={(event) => {
                          void updatePreference({
                            scheduleEnd: event.target.value || "07:00",
                          });
                        }}
                        className="studio-input font-mono-num h-9 w-full rounded-xl px-3 text-sm"
                      />
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                    {t("settingsScheduleHint")}
                  </p>
                </div>
              )}

              <PreferenceSwitch
                label={t("settingsScheduleOverride")}
                description={t("settingsScheduleOverrideDesc")}
                checked={prefs.scheduleAllowManualOverride}
                onChange={(checked) =>
                  void updatePreference({ scheduleAllowManualOverride: checked })
                }
              />
            </div>
          </Panel>
        </div>
      )}

      {/* TAB 4: ABOUT & APP */}
      {activeTab === "about" && (
        <div className="flex flex-col gap-4 animate-fade-up">
          <Panel title={t("settingsApplication")} description={t("settingsApplicationDesc")}>
            <div className="studio-inset flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
              <div>
                <p className="text-xs text-[var(--text-muted)]">{t("settingsInstalledVersion")}</p>
                <p className="font-mono-num mt-0.5 text-sm font-bold text-white">v{APP_VERSION}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={updateBusy}
                  onClick={() => {
                    void (async () => {
                      setUpdateBusy(true);
                      setUpdateMessage(null);
                      try {
                        const result = await checkForAppUpdates({
                          silent: false,
                          notifyFeed: true,
                          showModal: true,
                        });
                        setUpdateMessage(result.message);
                        setLatestDownloadUrl(result.latest?.downloadUrl ?? null);
                      } finally {
                        setUpdateBusy(false);
                      }
                    })();
                  }}
                >
                  {updateBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  {updateBusy ? t("settingsCheckingUpdates") : t("settingsCheckUpdatesNow")}
                </Button>
                {latestDownloadUrl && (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={updateBusy}
                    onClick={() => {
                      void (async () => {
                        setUpdateBusy(true);
                        setUpdateMessage(t("settingsDownloadingUpdate"));
                        try {
                          await openUpdateDownload(latestDownloadUrl);
                          setUpdateMessage(t("notificationsUpdateDownloadStarted"));
                        } catch (error) {
                          setUpdateMessage(
                            error instanceof Error
                              ? error.message
                              : t("notificationsUpdateDownloadFailed"),
                          );
                        } finally {
                          setUpdateBusy(false);
                        }
                      })();
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t("settingsDownloadUpdate")}
                  </Button>
                )}
              </div>
            </div>
            {updateMessage && (
              <p className="mt-2.5 text-xs text-[var(--text-secondary)]">{updateMessage}</p>
            )}

            <div className="mt-4">
              <label
                htmlFor="apiBaseUrl"
                className="text-eyebrow mb-1.5 block text-[var(--text-muted)]"
              >
                {t("settingsApiUrl")}
              </label>
              <input
                id="apiBaseUrl"
                type="text"
                inputMode="url"
                spellCheck={false}
                value={prefs.apiBaseUrl ?? DEFAULT_API_BASE_URL}
                onChange={(event) => {
                  const value = event.target.value;
                  setPrefs((current) => ({ ...current, apiBaseUrl: value || null }));
                }}
                onBlur={(event) => {
                  const value = normalizeApiBaseUrl(event.target.value);
                  void updatePreference({ apiBaseUrl: value || null }).then(() => {
                    setCachedApiBaseUrl(value || DEFAULT_API_BASE_URL);
                  });
                }}
                className="studio-input font-mono-num h-9 w-full rounded-xl px-3 text-xs"
              />
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                {t("settingsApiDefaultHint", { url: DEFAULT_API_BASE_URL })}
              </p>
            </div>
          </Panel>

          <Panel title={t("settingsAbout")} description={t("settingsAboutDesc")}>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Button onClick={() => void openPlatform(BP_MUSICAS_URL)}>
                <ExternalLink className="h-4 w-4" />
                {t("settingsAppOnline")}
              </Button>
              <Button
                variant="secondary"
                className="border-[#25D366]/35 bg-[#25D366]/10 text-[#25D366] hover:border-[#25D366]/55 hover:bg-[#25D366]/18"
                onClick={() => void openPlatform(supportWhatsAppUrl())}
              >
                <MessageCircle className="h-4 w-4" />
                {t("settingsSupportWhatsApp")}
              </Button>
            </div>

            <dl className="mt-4 grid gap-2 sm:grid-cols-3">
              <div className="studio-inset rounded-xl px-3.5 py-2.5">
                <dt className="text-[0.68rem] text-[var(--text-muted)]">{t("settingsWebuiVersion")}</dt>
                <dd className="font-mono-num mt-0.5 text-xs font-bold text-white">{WEBUI_VERSION}</dd>
              </div>
              <div className="studio-inset rounded-xl px-3.5 py-2.5">
                <dt className="text-[0.68rem] text-[var(--text-muted)]">{t("settingsCoreVersion")}</dt>
                <dd className="font-mono-num mt-0.5 text-xs font-bold text-white">{APP_CORE_VERSION}</dd>
              </div>
              <div className="studio-inset rounded-xl px-3.5 py-2.5">
                <dt className="text-[0.68rem] text-[var(--text-muted)]">{t("settingsRustcVersion")}</dt>
                <dd className="font-mono-num mt-0.5 text-xs font-bold text-white">{RUSTC_VERSION}</dd>
              </div>
            </dl>

            <div className="studio-inset mt-4 flex items-center gap-3 rounded-xl px-3.5 py-3">
              <img
                src="/images/cloudflare.png"
                alt="Cloudflare"
                className="h-9 w-auto shrink-0 object-contain"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">{t("settingsCloudflareTitle")}</p>
                <p className="mt-0.5 text-[0.72rem] leading-relaxed text-[var(--text-muted)]">
                  {t("settingsCloudflareDesc")}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
              {t("settingsRustNote")}
            </p>

            {/* Changelog */}
            <div className="mt-5 border-t border-white/[0.06] pt-4">
              <p className="text-eyebrow mb-3 text-[var(--accent)]">{t("settingsChangelog")}</p>
              <div className="space-y-2.5">
                {visibleChangelog.map((entry) => (
                  <div key={entry.version} className="studio-inset rounded-xl px-4 py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-mono-num text-xs font-bold text-white">v{entry.version}</p>
                      <p className="font-mono-num text-[0.68rem] text-[var(--text-muted)]">
                        {entry.date}
                      </p>
                    </div>
                    <ul className="mt-2 space-y-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {(entry.itemKeys ? entry.itemKeys.map((key) => t(key)) : entry.items).map(
                        (item) => (
                          <li key={item} className="flex gap-2">
                            <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-[var(--accent)]" />
                            <span>{item}</span>
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                ))}
              </div>
              {APP_CHANGELOG.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllChangelog((value) => !value)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)]"
                >
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${showAllChangelog ? "rotate-180" : ""}`}
                  />
                  {t(showAllChangelog ? "homeActivityLess" : "homeActivityMore")}
                </button>
              )}
            </div>

            {/* Legal Policies */}
            <div className="mt-5 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void openPlatform(BP_PRIVACY_DOWNLOADER_URL)}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {t("settingsPrivacyPolicy")}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void openPlatform(BP_PRIVACY_COOKIES_URL)}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {t("settingsCookiesPolicy")}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void openPlatform(BP_PRIVACY_CONDUCT_URL)}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {t("settingsConductCode")}
              </Button>
            </div>
            <p className="mt-2 text-xs text-[var(--text-muted)]">{t("settingsPoliciesHint")}</p>
          </Panel>
        </div>
      )}
    </div>
  );
}
