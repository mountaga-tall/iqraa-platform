import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CatalogueExplorer } from "@/components/catalogue-explorer";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type HomePageProps = { params: Promise<{ locale: string }> };
type CatalogueBookRow = {
  id: string; slug: string; author_name: string; price_xof: number; cover_object_key: string | null; category_id: string | null;
  book_translations: { title: string; description: string | null; locale: string }[];
};
type CategoryRow = { id: string; name_fr: string; name_ar: string; name_en: string };

export default async function HomePage({ params }: HomePageProps) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale;
  const t = getDictionary(locale);
  let books: {
    id: string; slug: string; author_name: string; price_xof: number; cover_url: string | null;
    category_id: string | null; category_name: string | null; title: string; description: string | null;
  }[] = [];
  let categories: { id: string; name: string }[] = [];
  try {
    const supabase = await createSupabaseServerClient();
    const [bookResult, categoryResult] = await Promise.all([
      supabase.from("books")
        .select("id, slug, author_name, price_xof, cover_object_key, category_id, book_translations!inner(title, description, locale)")
        .eq("status", "PUBLISHED")
        .eq("book_translations.locale", locale)
        .order("published_at", { ascending: false })
        .limit(50),
      supabase.from("categories").select("id, name_fr, name_ar, name_en").order("sort_order", { ascending: true })
    ]);
    const categoryRows = (categoryResult.data ?? []) as CategoryRow[];
    categories = categoryRows.map((item) => ({
      id: item.id,
      name: locale === "fr" ? item.name_fr : locale === "ar" ? item.name_ar : item.name_en
    }));
    const categoryNames = new Map(categories.map((item) => [item.id, item.name]));
    books = ((bookResult.data ?? []) as unknown as CatalogueBookRow[]).map((book) => {
      const translation = book.book_translations[0];
      return {
        id: book.id,
        slug: book.slug,
        author_name: book.author_name,
        price_xof: book.price_xof,
        category_id: book.category_id,
        category_name: book.category_id ? categoryNames.get(book.category_id) ?? null : null,
        title: translation.title,
        description: translation.description,
        cover_url: book.cover_object_key ? supabase.storage.from("book-covers").getPublicUrl(book.cover_object_key).data.publicUrl : null
      };
    });
  } catch {
    books = [];
    categories = [];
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
            ) : <CatalogueExplorer books={books} categories={categories} locale={locale} />}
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
