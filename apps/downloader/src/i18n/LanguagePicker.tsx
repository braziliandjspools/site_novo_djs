import { Check } from "lucide-react";
import { useLocale } from "./LocaleContext";
import { APP_LOCALES, LOCALE_LABELS, isAppLocale, type AppLocale } from "./types";
import type { MessageKey } from "./translate";

type LanguagePickerVariant = "cards" | "select" | "compact";

type LanguagePickerProps = {
  value: AppLocale;
  onChange: (locale: AppLocale) => void;
  /** `cards` no onboarding, `select` em Configurações, `compact` no canto do login. */
  variant?: LanguagePickerVariant;
  className?: string;
  disabled?: boolean;
};

const FLAGS: Record<AppLocale, string> = {
  "pt-BR": "🇧🇷",
  en: "🇺🇸",
  es: "🇪🇸",
};

const SHORT_LABELS: Record<AppLocale, string> = {
  "pt-BR": "PT",
  en: "EN",
  es: "ES",
};

const NAME_KEYS: Record<AppLocale, MessageKey> = {
  "pt-BR": "languagePortuguese",
  en: "languageEnglish",
  es: "languageSpanish",
};

export function LanguagePicker({
  value,
  onChange,
  variant = "cards",
  className = "",
  disabled = false,
}: LanguagePickerProps) {
  const { t } = useLocale();

  if (variant === "select") {
    return (
      <select
        value={value}
        disabled={disabled}
        aria-label={t("languageChooseLanguage")}
        onChange={(event) => {
          if (isAppLocale(event.target.value)) onChange(event.target.value);
        }}
        className={`studio-input rounded-xl px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-55 ${className}`}
      >
        {APP_LOCALES.map((option) => (
          <option key={option} value={option} className="bg-[#13171f] text-white">
            {LOCALE_LABELS[option]}
          </option>
        ))}
      </select>
    );
  }

  if (variant === "compact") {
    return (
      <div
        role="group"
        aria-label={t("languageChooseLanguage")}
        className={`inline-flex items-center gap-0.5 rounded-xl border border-white/[0.09] bg-[#0d1015]/85 p-1 backdrop-blur-md ${className}`}
      >
        {APP_LOCALES.map((option) => {
          const active = option === value;
          return (
            <button
              key={option}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              title={LOCALE_LABELS[option]}
              onClick={() => onChange(option)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent-border)]"
                  : "text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              {SHORT_LABELS[option]}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={t("languageChooseLanguage")}
      className={`grid gap-3 sm:grid-cols-3 ${className}`}
    >
      {APP_LOCALES.map((option) => {
        const active = option === value;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(option)}
            className={`group flex flex-col items-center gap-2 rounded-2xl border px-4 py-5 text-center transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-55 ${
              active
                ? "border-[var(--accent-border)] bg-[var(--accent-soft)] shadow-[0_12px_32px_rgba(30,215,96,0.1)]"
                : "border-white/[0.07] bg-[var(--bg-surface)] hover:border-white/[0.16] hover:bg-[var(--bg-elevated)]"
            }`}
          >
            <span className="text-2xl leading-none" aria-hidden>
              {FLAGS[option]}
            </span>
            <span className={`text-sm font-bold ${active ? "text-white" : "text-zinc-200"}`}>
              {LOCALE_LABELS[option]}
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">{t(NAME_KEYS[option])}</span>
            <span
              className={`mt-1 flex h-5 w-5 items-center justify-center rounded-full transition-colors ${
                active
                  ? "bg-[var(--accent)] text-[#06110a]"
                  : "border border-white/10 text-transparent"
              }`}
            >
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
