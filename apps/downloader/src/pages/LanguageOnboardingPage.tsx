import { useState } from "react";
import { ArrowRight, Globe, Loader2 } from "lucide-react";
import { Button } from "../components/ui/Button";
import { BrsLogo } from "../components/Branding/BrsLogo";
import { LanguagePicker } from "../i18n/LanguagePicker";
import { useLocale } from "../i18n/LocaleContext";
import { translate } from "../i18n/translate";
import type { AppLocale } from "../i18n/types";

type LanguageOnboardingPageProps = {
  onConfirmed?: () => void;
};

/** Primeira tela do app: escolha de idioma, antes do login. */
export function LanguageOnboardingPage({ onConfirmed }: LanguageOnboardingPageProps) {
  const { locale, confirmLocale } = useLocale();
  const [selected, setSelected] = useState<AppLocale>(locale);
  const [saving, setSaving] = useState(false);

  const preview = (key: Parameters<typeof translate>[1]) => translate(selected, key);

  async function handleContinue() {
    setSaving(true);
    try {
      await confirmLocale(selected);
      onConfirmed?.();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="auth-atmosphere relative flex h-screen flex-col items-center justify-center overflow-hidden px-6">
      <div className="studio-card relative z-10 w-full max-w-xl overflow-hidden rounded-2xl animate-fade-up">
        <div className="br-stripe-thin" />
        <div className="px-7 pb-7 pt-8 text-center">
          <BrsLogo className="mx-auto h-9 w-auto max-w-[210px] object-contain" />

          <div className="mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent-border)]">
            <Globe className="h-6 w-6" strokeWidth={1.75} />
          </div>

          <h1 className="font-display mt-4 text-2xl font-bold tracking-tight text-white">
            {preview("languageTitle")}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-[0.84rem] leading-relaxed text-[var(--text-secondary)]">
            {preview("languageSubtitle")}
          </p>

          <LanguagePicker
            value={selected}
            onChange={setSelected}
            variant="cards"
            disabled={saving}
            className="mt-7 w-full"
          />

          <Button
            disabled={saving}
            className="mt-7 h-10 w-full max-w-xs"
            onClick={() => void handleContinue()}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {preview("languageContinue")}
            {!saving && <ArrowRight className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
