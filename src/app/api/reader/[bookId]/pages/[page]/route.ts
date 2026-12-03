import { NextResponse } from "next/server";
import { requireReaderAccess } from "@/lib/reader-access";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ bookId: string; page: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { bookId, page: rawPage } = await params;
  const page = Number(rawPage);
  if (!Number.isSafeInteger(page) || page < 1) return new NextResponse(null, { status: 404 });

  const access = await requireReaderAccess(bookId);
  if (!access || !access.book.page_count || page > access.book.page_count) {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }

  const bucket = process.env.SUPABASE_BOOKS_BUCKET ?? "iqraa-books-private";
  const objectKey = `books/${bookId}/pages/${page}.webp`;
  const { data, error } = await createSupabaseAdminClient().storage.from(bucket).download(objectKey);
  if (error || !data) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });

  return new NextResponse(data, {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(data.size),
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline"
    }
  });
}
