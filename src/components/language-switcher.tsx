import Link from "next/link";
import { locales, localeNames, type Locale } from "@/i18n/config";

const localeFlags: Record<Locale, string> = { fr: "🇫🇷", ar: "🇸🇦", en: "🇬🇧" };

type LanguageSwitcherProps = {
  locale: Locale;
  label: string;
};

export function LanguageSwitcher({ locale, label }: LanguageSwitcherProps) {
  return (
    <nav className="language-switcher" aria-label={label}>
      {locales.map((code) => (
        <Link
          key={code}
          href={`/${code}`}
          lang={code}
          hrefLang={code}
          aria-current={locale === code ? "page" : undefined}
          className={locale === code ? "language-link is-active" : "language-link"}
          aria-label={localeNames[code]}
          title={localeNames[code]}
        >
          <span aria-hidden="true" className="language-flag-emoji">{localeFlags[code]}</span>
          <span className="sr-only">{localeNames[code]}</span>
        </Link>
      ))}
    </nav>
  );
}
