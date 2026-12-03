import { NextRequest, NextResponse } from "next/server";
import { requireReaderAccess } from "@/lib/reader-access";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Locale } from "@/i18n/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ bookId: string }> };

export async function GET(request: NextRequest, { params }: Context) {
  const { bookId } = await params;
  const access = await requireReaderAccess(bookId);
  if (!access) return NextResponse.json({ error: "not_found" }, { status: 404, headers: { "Cache-Control": "private, no-store" } });

  const locale = request.nextUrl.searchParams.get("locale") ?? "fr";
  const safeLocale: Locale = ["fr", "ar", "en"].includes(locale) ? locale as Locale : "fr";
  const admin = createSupabaseAdminClient();
  const [{ data: translation }, { data: progress }] = await Promise.all([
    admin.from("book_translations").select("title").eq("book_id", bookId).eq("locale", safeLocale).maybeSingle(),
    admin.from("reading_progress").select("last_page").eq("user_id", access.userId).eq("book_id", bookId).maybeSingle()
  ]);

  return NextResponse.json({
    bookId,
    title: translation?.title ?? "IQRAA",
    pageCount: access.book.page_count ?? 0,
    initialPage: progress?.last_page ?? 1
  }, { headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" } });
}
