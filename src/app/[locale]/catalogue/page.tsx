import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type Props = { params: Promise<{ locale: string }> };

export const dynamic = "force-dynamic";

export default async function CataloguePage({ params }: Props) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const t = getDictionary(rawLocale);
  let books: Array<{ id: string; slug: string; price_xof: number; author_name: string; page_count: number | null; cover_object_key: string | null; title: string; description: string | null }> = [];

  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.from("books").select("id,slug,price_xof,author_name,page_count,cover_object_key").eq("status", "PUBLISHED").order("published_at", { ascending: false });
    for (const book of data ?? []) {
      const { data: translation } = await admin.from("book_translations").select("title,description").eq("book_id", book.id).eq("locale", rawLocale).maybeSingle();
      const { data: fallback } = translation ? { data: null } : await admin.from("book_translations").select("title,description").eq("book_id", book.id).eq("locale", "fr").maybeSingle();
      if (translation?.title || fallback?.title) books.push({ ...book, title: translation?.title ?? fallback!.title, description: translation?.description ?? fallback?.description ?? null });
    }
  } catch {
    books = [];
  }

  const money = new Intl.NumberFormat(rawLocale === "fr" ? "fr-FR" : rawLocale === "ar" ? "ar" : "en-US");
  return (
    <>
      <SiteHeader locale={rawLocale} nav={t.nav} brandDescriptor={t.brand.descriptor} />
      <main className="container">
        <header className="iqraa-page-heading"><span className="eyebrow">{t.catalogue.eyebrow}</span><h1>{t.catalogue.title}</h1><p>{t.catalogue.description}</p></header>
        {books.length ? <section className="iqraa-book-grid" aria-label={t.nav.catalogue}>
          {books.map((book) => <article className="iqraa-book-card" key={book.id}>
            <Link href={`/${rawLocale}/book/${book.slug}`} className="iqraa-book-cover">
              {book.cover_object_key ? <Image src={`/api/catalogue/${book.id}/cover`} alt="" width={360} height={480} unoptimized /> : <span aria-hidden="true">اقرأ<br />IQRAA</span>}
            </Link>
            <div className="iqraa-book-card-content"><h2><Link href={`/${rawLocale}/book/${book.slug}`}>{book.title}</Link></h2><p>{book.author_name}</p><span className="iqraa-price">{money.format(book.price_xof)} FCFA</span></div>
          </article>)}
        </section> : <div className="catalogue-empty"><span className="empty-ornament">۞</span><h3>{t.catalogue.emptyTitle}</h3><p>{t.catalogue.emptyDescription}</p></div>}
      </main>
      <SiteFooter footer={t.footer} />
    </>
  );
}
