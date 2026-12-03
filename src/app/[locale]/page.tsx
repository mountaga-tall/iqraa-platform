import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatXof } from "@/lib/money";

type HomePageProps = { params: Promise<{ locale: string }> };
type CatalogueBookRow = { id: string; slug: string; author_name: string; price_xof: number; cover_object_key: string | null; book_translations: { title: string; description: string | null; locale: string }[] };
type CatalogueBook = Omit<CatalogueBookRow, "cover_object_key"> & { cover_url: string | null };

export default async function HomePage({ params }: HomePageProps) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale;
  const t = getDictionary(locale);
  let books: CatalogueBook[] = [];
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("books")
      .select("id, slug, author_name, price_xof, cover_object_key, book_translations!inner(title, description, locale)")
      .eq("status", "PUBLISHED")
      .eq("book_translations.locale", locale)
      .order("published_at", { ascending: false })
      .limit(30);
    books = ((data ?? []) as unknown as CatalogueBookRow[]).map((book) => ({
      ...book,
      cover_url: book.cover_object_key ? supabase.storage.from("book-covers").getPublicUrl(book.cover_object_key).data.publicUrl : null
    })) as CatalogueBook[];
  } catch {
    books = [];
  }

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
              <Link className="button button-gold" href={`/${locale}#catalogue`}>{t.hero.primaryCta}<span aria-hidden="true">↗</span></Link>
              <Link className="text-link" href={`/${locale}#about`}>{t.hero.secondaryCta}</Link>
            </div>
            <div className="hero-seal" aria-hidden="true"><span lang="ar">اقرأ</span><small>IQRAA</small></div>
          </div>
        </section>

        <section className="intro-section" id="about">
          <div className="container intro-grid">
            <div><span className="eyebrow">{t.catalogue.eyebrow}</span><h2>{t.catalogue.title}</h2></div>
            <p className="intro-copy">{t.catalogue.description}</p>
          </div>
        </section>

        <section className="catalogue-section" id="catalogue">
          <div className="container">
            {books.length === 0 ? (
              <div className="catalogue-empty"><span className="empty-ornament" aria-hidden="true">۞</span><h3>{t.catalogue.emptyTitle}</h3><p>{t.catalogue.emptyDescription}</p></div>
            ) : (
              <div className="catalogue-grid">
                {books.map((book) => {
                  const translation = book.book_translations[0];
                  return <article className="catalogue-book" key={book.id}>
                    <div className="catalogue-cover" aria-hidden="true">{book.cover_url ? <Image src={book.cover_url} alt="" fill sizes="(max-width: 700px) 80vw, 280px" unoptimized /> : <><span>اقرأ</span><small>IQRAA</small></>}</div>
                    <div className="catalogue-book-body">
                      <h3><Link href={`/${locale}/books/${book.slug}`}>{translation.title}</Link></h3>
                      <p className="catalogue-author">{book.author_name}</p>
                      <p className="catalogue-description">{translation.description}</p>
                      <div className="catalogue-book-bottom"><strong>{formatXof(Number(book.price_xof), locale)}</strong><Link className="button button-small button-outline" href={`/${locale}/books/${book.slug}`}>{locale === "fr" ? "Découvrir" : locale === "ar" ? "التفاصيل" : "Discover"} →</Link></div>
                    </div>
                  </article>;
                })}
              </div>
            )}
            <div className="value-grid">
              <article className="value-card"><span className="value-icon" aria-hidden="true">❧</span><h3>{t.values.readingTitle}</h3><p>{t.values.readingText}</p></article>
              <article className="value-card"><span className="value-icon" aria-hidden="true">◈</span><h3>{t.values.accessTitle}</h3><p>{t.values.accessText}</p></article>
              <article className="value-card"><span className="value-icon" aria-hidden="true">✧</span><h3>{t.values.languagesTitle}</h3><p>{t.values.languagesText}</p></article>
            </div>
          </div>
        </section>

        <section className="account-section" id="account">
          <div className="container account-panel">
            <span className="eyebrow">{t.account.eyebrow}</span><h2>{t.account.title}</h2><p>{t.account.description}</p>
            <div className="hero-actions">
              <Link className="button button-gold" href={`/${locale}/register`}>{locale === "fr" ? "Créer un compte" : locale === "ar" ? "إنشاء حساب" : "Create an account"}</Link>
              <Link className="text-link" style={{ color: "var(--iqra-green)" }} href={`/${locale}/login`}>{locale === "fr" ? "Se connecter" : locale === "ar" ? "تسجيل الدخول" : "Sign in"}</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter footer={t.footer} />
    </>
  );
}
