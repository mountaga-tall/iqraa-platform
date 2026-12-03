import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ bookId: string }> };

async function authorizeAdmin() {
  const session = await createSupabaseServerClient();
  const { data: auth } = await session.auth.getUser();
  if (!auth.user) return { response: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin.from("users").select("role,disabled_at").eq("id", auth.user.id).maybeSingle();
  if (!profile || profile.role !== "ADMIN" || profile.disabled_at) return { response: NextResponse.json({ error: "forbidden" }, { status: 403 }) };
  return { admin };
}

export async function POST(request: NextRequest, { params }: Context) {
  const { bookId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) return NextResponse.json({ error: "invalid_book" }, { status: 400 });
  const auth = await authorizeAdmin();
  if ("response" in auth) return auth.response;
  const { admin } = auth;
  const { data: book } = await admin.from("books").select("id,status").eq("id", bookId).maybeSingle();
  if (!book || book.status !== "DRAFT") return NextResponse.json({ error: "draft_book_required" }, { status: 409 });

  const kind = request.nextUrl.searchParams.get("kind");
  const bucket = process.env.SUPABASE_BOOKS_BUCKET ?? "iqraa-books-private";

  if (kind === "complete") {
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
    const pageCount = typeof body === "object" && body !== null && "pageCount" in body ? Number((body as { pageCount: unknown }).pageCount) : NaN;
    if (!Number.isSafeInteger(pageCount) || pageCount < 1 || pageCount > 400) return NextResponse.json({ error: "invalid_page_count" }, { status: 400 });
    const { data: pages, error } = await admin.storage.from(bucket).list(`books/${bookId}/pages`, { limit: 500 });
    const expected = new Set(Array.from({ length: pageCount }, (_, index) => `${index + 1}.webp`));
    if (error || !pages || pages.length !== pageCount || pages.some((page) => !expected.has(page.name))) {
      return NextResponse.json({ error: "page_upload_incomplete" }, { status: 409 });
    }
    const { error: updateError } = await admin.from("books").update({ page_count: pageCount }).eq("id", bookId);
    if (updateError) return NextResponse.json({ error: "book_update_failed" }, { status: 503 });
    return NextResponse.json({ ready: true, pageCount }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size < 12) return NextResponse.json({ error: "file_required" }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());

  if (kind === "source") {
    if (file.size > 50 * 1024 * 1024 || new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") {
      return NextResponse.json({ error: "invalid_pdf" }, { status: 400 });
    }
    const objectKey = `books/${bookId}/source/original.pdf`;
    const { error } = await admin.storage.from(bucket).upload(objectKey, bytes, { contentType: "application/pdf", upsert: true });
    if (error) return NextResponse.json({ error: "source_upload_failed" }, { status: 503 });
    const { error: updateError } = await admin.from("books").update({ source_object_key: objectKey, page_count: null }).eq("id", bookId);
    if (updateError) return NextResponse.json({ error: "book_update_failed" }, { status: 503 });
    return NextResponse.json({ sourceStored: true }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (kind === "page") {
    const page = Number(form.get("page"));
    if (!Number.isSafeInteger(page) || page < 1 || page > 400 || file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "invalid_page" }, { status: 400 });
    if (new TextDecoder().decode(bytes.slice(0, 4)) !== "RIFF" || new TextDecoder().decode(bytes.slice(8, 12)) !== "WEBP") {
      return NextResponse.json({ error: "webp_required" }, { status: 415 });
    }
    const objectKey = `books/${bookId}/pages/${page}.webp`;
    const { error } = await admin.storage.from(bucket).upload(objectKey, bytes, { contentType: "image/webp", upsert: true });
    if (error) return NextResponse.json({ error: "page_upload_failed" }, { status: 503 });
    return NextResponse.json({ uploaded: page }, { headers: { "Cache-Control": "private, no-store" } });
  }

  return NextResponse.json({ error: "unknown_import_action" }, { status: 400 });
}
