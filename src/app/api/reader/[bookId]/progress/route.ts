import { NextRequest, NextResponse } from "next/server";
import { requireReaderAccess } from "@/lib/reader-access";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ bookId: string }> };

export async function PUT(request: NextRequest, { params }: Context) {
  const { bookId } = await params;
  const access = await requireReaderAccess(bookId);
  if (!access || !access.book.page_count) return NextResponse.json({ error: "not_found" }, { status: 404 });

  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  const page = typeof payload === "object" && payload !== null && "page" in payload ? Number((payload as { page: unknown }).page) : NaN;
  if (!Number.isSafeInteger(page) || page < 1 || page > access.book.page_count) {
    return NextResponse.json({ error: "invalid_page" }, { status: 400 });
  }

  const { error } = await createSupabaseAdminClient().from("reading_progress").upsert({
    user_id: access.userId,
    book_id: bookId,
    last_page: page,
    updated_at: new Date().toISOString()
  }, { onConflict: "user_id,book_id" });

  if (error) return NextResponse.json({ error: "progress_unavailable" }, { status: 503 });
  return NextResponse.json({ ok: true, page }, { headers: { "Cache-Control": "private, no-store" } });
}
