import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";

type HomePageProps = { params: Promise<{ locale: string }> };

export default async function HomePage({ params }: HomePageProps) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();

  const locale = rawLocale;
  const t = getDictionary(locale);

  return (
    <>
      <a className="skip-link" href="#main-content">{t.a11y.skipToContent}</a>
      <SiteHeader locale={locale} nav={t.nav} brandDescriptor={t.brand.descriptor} />
      <main id="main-content">
        <section className="hero">
          <div className="hero-pattern" aria-hidden="true" />
          <div className="container hero-content">
            <span className="eyebrow hero-eyebrow">{t.hero.eyebrow}</span>
            <span className="hero-ornament" aria-hidden="true">۞</span>
            <h1>{t.hero.title}</h1>
            <p className="hero-description">{t.hero.description}</p>
            <div className="hero-actions">
              <Link className="button button-gold" href={`/${locale}/catalogue`}>
                {t.hero.primaryCta}<span aria-hidden="true">↗</span>
              </Link>
              <Link className="text-link" href={`/${locale}#about`}>{t.hero.secondaryCta}</Link>
            </div>
            <div className="hero-seal" aria-hidden="true">
              <span lang="ar">اقرأ</span><small>IQRAA</small>
            </div>
          </div>
        </section>

        <section className="intro-section" id="about">
          <div className="container intro-grid">
            <div>
              <span className="eyebrow">{t.catalogue.eyebrow}</span>
              <h2>{t.catalogue.title}</h2>
            </div>
            <p className="intro-copy">{t.catalogue.description}</p>
          </div>
        </section>

        <section className="catalogue-section" id="catalogue">
          <div className="container">
            <div className="catalogue-empty">
              <span className="empty-ornament" aria-hidden="true">۞</span>
              <h3>{t.catalogue.emptyTitle}</h3>
              <p>{t.catalogue.emptyDescription}</p>
            </div>
            <div className="value-grid">
              <article className="value-card">
                <span className="value-icon" aria-hidden="true">❧</span>
                <h3>{t.values.readingTitle}</h3><p>{t.values.readingText}</p>
              </article>
              <article className="value-card">
                <span className="value-icon" aria-hidden="true">◈</span>
                <h3>{t.values.accessTitle}</h3><p>{t.values.accessText}</p>
              </article>
              <article className="value-card">
                <span className="value-icon" aria-hidden="true">✧</span>
                <h3>{t.values.languagesTitle}</h3><p>{t.values.languagesText}</p>
              </article>
            </div>
          </div>
        </section>

        <section className="account-section" id="account">
          <div className="container account-panel">
            <span className="eyebrow">{t.account.eyebrow}</span>
            <h2>{t.account.title}</h2>
            <p>{t.account.description}</p>
            <span className="account-status">{t.account.status}</span>
          </div>
        </section>
      </main>
      <SiteFooter footer={t.footer} />
    </>
  );
}
