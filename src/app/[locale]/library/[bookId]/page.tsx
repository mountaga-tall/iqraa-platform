import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FlipbookReader, type FlipbookPage, type FlipbookTocItem } from "@/components/flipbook-reader";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; bookId: string }> };

const copy = {
  fr: { back: "Retour à ma bibliothèque", reader: "Lecteur du livre", toc: "Sommaire", previous: "Précédent", next: "Suivant", page: "Page", fullscreen: "Plein écran", closeFullscreen: "Quitter le plein écran", unavailable: "Ce livre n'est pas disponible dans votre bibliothèque." },
  en: { back: "Back to my library", reader: "Book reader", toc: "Contents", previous: "Previous", next: "Next", page: "Page", fullscreen: "Fullscreen", closeFullscreen: "Exit fullscreen", unavailable: "This book is not available in your library." },
  ar: { back: "العودة إلى مكتبتي", reader: "قارئ الكتاب", toc: "الفهرس", previous: "السابق", next: "التالي", page: "صفحة", fullscreen: "ملء الشاشة", closeFullscreen: "إغلاق ملء الشاشة", unavailable: "هذا الكتاب غير متاح في مكتبتك." }
} as const;

export default async function BookReaderPage({ params }: Props) {
  const { locale: rawLocale, bookId } = await params;
  if (!isLocale(rawLocale) || !/^[0-9a-f-]{36}$/i.test(bookId)) notFound();
  const locale = rawLocale;
  const t = copy[locale];
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?next=/${locale}/library/${bookId}`);

  const { data: profile } = await supabase.from("users").select("id, disabled_at, display_name").eq("auth_user_id", user.id).maybeSingle();
  if (!profile || profile.disabled_at) redirect(`/${locale}/login`);

  const { data: entitlement } = await supabase.from("library_entitlements")
    .select("id, suspended_at").eq("user_id", profile.id).eq("book_id", bookId).maybeSingle();
  if (!entitlement || entitlement.suspended_at) notFound();

  const { data: progress } = await supabase.from("reading_progress").select("last_page").eq("user_id", profile.id).eq("book_id", bookId).maybeSingle();
  const { data: book } = await supabase.from("books")
    .select("id, toc, book_translations(title, locale), book_pages(page_number, object_key)")
    .eq("id", bookId).maybeSingle();
  if (!book) notFound();

  const translations = (book.book_translations as { title: string; locale: string }[] | null) ?? [];
  const translation = translations.find((item) => item.locale === locale) ?? translations[0];
  const rows = (book.book_pages as { page_number: number; object_key: string }[] | null) ?? [];
  rows.sort((a, b) => a.page_number - b.page_number);
  const pages: FlipbookPage[] = rows.map((row) => ({
    src: `/api/library/${bookId}/pages/${row.page_number}`,
    alt: `${translation?.title ?? "IQRAA"} — ${t.page} ${row.page_number}`
  }));

  const toc = (book.toc as FlipbookTocItem[] | null) ?? [];

  if (!pages.length) return <main className="container" style={{ paddingBlock: 64 }}>
    <Link className="text-link" style={{ color: "var(--iqra-green)" }} href={`/${locale}/library`}>← {t.back}</Link>
    <p role="status">{t.unavailable}</p>
  </main>;

  return <main style={{ minHeight: "70vh", paddingBlock: 24 }}>
    <div className="container"><Link className="text-link" style={{ color: "var(--iqra-green)" }} href={`/${locale}/library`}>← {t.back}</Link></div>
    <FlipbookReader
      pages={pages}
      toc={toc}
      tocLabel={t.toc}
      initialPage={progress?.last_page ?? 1}
      onPageChange={(pageNumber) => { fetch(`/api/library/${bookId}/progress`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pageNumber }), keepalive: true }).catch(() => undefined); }}
      title={translation?.title ?? "IQRAA"}
      readerLabel={t.reader}
      previousLabel={t.previous}
      nextLabel={t.next}
      pageLabel={t.page}
      fullscreenLabel={t.fullscreen}
      closeFullscreenLabel={t.closeFullscreen}
      watermark={profile.display_name ? `${profile.display_name} · IQRAA` : "IQRAA"}
    />
  </main>;
}
