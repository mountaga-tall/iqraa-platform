import { notFound } from "next/navigation";
import { FlipbookReader } from "@/components/flipbook-reader";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/config";
import { requireReaderAccess } from "@/lib/reader-access";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type ReaderPageProps = { params: Promise<{ locale: string; bookId: string }> };

export default async function ReaderPage({ params }: ReaderPageProps) {
  const { locale: rawLocale, bookId } = await params;
  if (!isLocale(rawLocale)) notFound();

  const access = await requireReaderAccess(bookId);
  if (!access || !access.book.page_count) notFound();

  const admin = createSupabaseAdminClient();
  const [{ data: translation }, { data: progress }] = await Promise.all([
    admin.from("book_translations").select("title").eq("book_id", bookId).eq("locale", rawLocale).maybeSingle(),
    admin.from("reading_progress").select("last_page").eq("user_id", access.userId).eq("book_id", bookId).maybeSingle()
  ]);
  if (!translation?.title) notFound();

  const dictionary = getDictionary(rawLocale);
  return (
    <>
      <SiteHeader locale={rawLocale} nav={dictionary.nav} brandDescriptor={dictionary.brand.descriptor} />
      <main className="container" style={{ paddingBlock: "42px 72px" }}>
        <FlipbookReader
          bookId={bookId}
          title={translation.title}
          pageCount={access.book.page_count}
          initialPage={progress?.last_page ?? 1}
          locale={rawLocale}
        />
      </main>
      <SiteFooter footer={dictionary.footer} />
    </>
  );
}
