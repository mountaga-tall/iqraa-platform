import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ bookId: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { bookId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) return new NextResponse(null, { status: 404 });
  const admin = createSupabaseAdminClient();
  const { data: book } = await admin.from("books").select("cover_object_key").eq("id", bookId).eq("status", "PUBLISHED").maybeSingle();
  if (!book?.cover_object_key) return new NextResponse(null, { status: 404 });
  const bucket = process.env.SUPABASE_BOOKS_BUCKET ?? "iqraa-books-private";
  const { data, error } = await admin.storage.from(bucket).download(book.cover_object_key);
  if (error || !data) return new NextResponse(null, { status: 404 });
  return new NextResponse(data, { headers: { "Content-Type": data.type || "image/webp", "Cache-Control": "public, max-age=300, s-maxage=300", "X-Content-Type-Options": "nosniff" } });
}
