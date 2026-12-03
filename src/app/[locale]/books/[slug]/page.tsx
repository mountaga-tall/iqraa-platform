import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createOrderAction } from "../../commerce-actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatXof } from "@/lib/money";
import { isLocale } from "@/i18n/config";

const labels = {
  fr: { back: "Retour au catalogue", author: "Auteur", pages: "Pages", language: "Langue originale", buy: "Acheter cet ouvrage", secure: "Paiement vérifié manuellement. Lecture en ligne dans votre bibliothèque après validation.", unavailable: "Ouvrage indisponible." },
  en: { back: "Back to catalogue", author: "Author", pages: "Pages", language: "Original language", buy: "Purchase this book", secure: "Payments are manually verified. Online reading is enabled after approval.", unavailable: "Book unavailable." },
  ar: { back: "العودة إلى الفهرس", author: "المؤلف", pages: "الصفحات", language: "اللغة الأصلية", buy: "شراء هذا الكتاب", secure: "يتم التحقق من الدفع يدوياً، ثم يُتاح الكتاب للقراءة عبر الإنترنت.", unavailable: "الكتاب غير متاح." }
} as const;

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; slug: string }> };
export default async function BookDetailPage({ params }: Props) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const t = labels[raw];
  const supabase = await createSupabaseServerClient();
  const { data: book } = await supabase.from("books")
    .select("id, slug, author_name, original_language, price_xof, page_count, cover_object_key, book_translations(title, subtitle, description, locale)")
    .eq("slug", slug).eq("status", "PUBLISHED").maybeSingle();
  const translation = (book?.book_translations as { title: string; subtitle: string | null; description: string | null; locale: string }[] | null)?.find((item) => item.locale === raw);
  if (!book || !translation) notFound();

  return <main className="container book-detail-page">
    <Link className="auth-link" href={`/${raw}#catalogue`}>← {t.back}</Link>
    <div className="book-detail-grid">
      <div className="book-detail-cover" aria-hidden="true">{book.cover_object_key ? <Image src={supabase.storage.from("book-covers").getPublicUrl(book.cover_object_key).data.publicUrl} alt="" fill sizes="(max-width: 700px) 90vw, 420px" unoptimized /> : <><span>اقرأ</span><strong>IQRAA</strong></>}</div>
      <div className="book-detail-content">
        <span className="eyebrow">IQRAA · {book.original_language.toUpperCase()}</span>
        <h1>{translation.title}</h1>
        {translation.subtitle && <h2>{translation.subtitle}</h2>}
        <p className="book-detail-author">{t.author} : {book.author_name}</p>
        {book.page_count && <p className="book-detail-meta">{t.pages} : {book.page_count}</p>}
        <p className="book-detail-meta">{t.language} : {book.original_language.toUpperCase()}</p>
        <p className="book-detail-description">{translation.description}</p>
        <strong className="book-detail-price">{formatXof(Number(book.price_xof), raw)}</strong>
        <form action={createOrderAction}>
          <input type="hidden" name="locale" value={raw} /><input type="hidden" name="bookId" value={book.id} />
          <button className="button button-gold" type="submit">{t.buy} →</button>
        </form>
        <p className="book-detail-secure">{t.secure}</p>
      </div>
    </div>
  </main>;
}
