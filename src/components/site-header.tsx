import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { LanguageSwitcher } from "./language-switcher";

type SiteHeaderProps = {
  locale: Locale;
  nav: Dictionary["nav"];
  brandDescriptor: string;
};

export function SiteHeader({ locale, nav, brandDescriptor }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="brand-lockup" href={`/${locale}`} aria-label="IQRAA — accueil">
          <span className="brand-calligraphy" lang="ar" dir="rtl">اقرأ</span>
          <span className="brand-wordmark">
            <strong>IQRAA</strong>
            <small>{brandDescriptor}</small>
          </span>
        </Link>

        <nav className="main-nav" aria-label={nav.home}>
          <Link href={`/${locale}`}>{nav.home}</Link>
          <Link href={`/${locale}#catalogue`}>{nav.catalogue}</Link>
          <Link href={`/${locale}#about`}>{nav.about}</Link>
        </nav>

        <div className="header-actions">
          <LanguageSwitcher locale={locale} label={nav.language} />
          <Link className="button button-small button-outline" href={`/${locale}#account`}>
            {nav.account}
          </Link>
        </div>
      </div>
    </header>
  );
}
