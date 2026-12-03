import Image from "next/image";
import { notFound } from "next/navigation";
import { BuyBookButton } from "@/components/buy-book-button";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type Props = { params: Promise<{ locale: string; slug: string }> };
export const dynamic = "force-dynamic";

export default async function BookDetailPage({ params }: Props) {
  const { locale: rawLocale, slug } = await params;
  if (!isLocale(rawLocale)) notFound();
  const admin = createSupabaseAdminClient();
  const { data: book } = await admin.from("books").select("id,slug,author_name,original_language,price_xof,page_count,cover_object_key").eq("slug", slug).eq("status", "PUBLISHED").maybeSingle();
  if (!book) notFound();
  const { data: translation } = await admin.from("book_translations").select("title,subtitle,description").eq("book_id", book.id).eq("locale", rawLocale).maybeSingle();
  const { data: fallback } = translation ? { data: null } : await admin.from("book_translations").select("title,subtitle,description").eq("book_id", book.id).eq("locale", "fr").maybeSingle();
  const text = translation ?? fallback;
  if (!text?.title) notFound();
  const dictionary = getDictionary(rawLocale);
  const money = new Intl.NumberFormat(rawLocale === "fr" ? "fr-FR" : rawLocale === "ar" ? "ar" : "en-US");

  return (
    <>
      <SiteHeader locale={rawLocale} nav={dictionary.nav} brandDescriptor={dictionary.brand.descriptor} />
      <main className="container iqraa-book-detail">
        <div className="iqraa-book-detail-cover">{book.cover_object_key ? <Image src={`/api/catalogue/${book.id}/cover`} alt="" width={600} height={800} unoptimized /> : <div className="iqraa-book-cover-placeholder" aria-hidden="true">اقرأ<br />IQRAA</div>}</div>
        <section className="iqraa-book-detail-copy">
          <span className="eyebrow">{book.original_language.toUpperCase()}</span>
          <h1>{text.title}</h1>
          {text.subtitle && <h2>{text.subtitle}</h2>}
          <p>{rawLocale === "ar" ? "المؤلف" : rawLocale === "en" ? "Author" : "Auteur"} : {book.author_name}</p>
          <p>{text.description}</p>
          <p>{rawLocale === "ar" ? "عدد الصفحات" : rawLocale === "en" ? "Pages" : "Nombre de pages"} : {book.page_count ?? "—"}</p>
          <div className="iqraa-price">{money.format(book.price_xof)} FCFA</div>
          <div style={{ marginTop: 22 }}><BuyBookButton bookId={book.id} locale={rawLocale} /></div>
        </section>
      </main>
      <SiteFooter footer={dictionary.footer} />
    </>
  );
}
