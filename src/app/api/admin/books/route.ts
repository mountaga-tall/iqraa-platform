import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const session = await createSupabaseServerClient();
  const { data: auth } = await session.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin.from("users").select("role,disabled_at").eq("id", auth.user.id).maybeSingle();
  if (!profile || profile.role !== "ADMIN" || profile.disabled_at) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  const data = body as Record<string, unknown>;
  const slug = typeof data.slug === "string" ? data.slug.trim().toLowerCase() : "";
  const author = typeof data.authorName === "string" ? data.authorName.trim() : "";
  const title = typeof data.titleFr === "string" ? data.titleFr.trim() : "";
  const description = typeof data.descriptionFr === "string" ? data.descriptionFr.trim() : "";
  const language = ["fr", "ar", "en", "und"].includes(String(data.originalLanguage)) ? String(data.originalLanguage) : "fr";
  const price = Number(data.priceXof);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 180 || author.length < 2 || author.length > 240 || title.length < 2 || title.length > 300 || !Number.isSafeInteger(price) || price < 0 || price > 100000000) {
    return NextResponse.json({ error: "invalid_book_data" }, { status: 400 });
  }

  const { data: book, error } = await admin.from("books").insert({
    slug, author_name: author, original_language: language, price_xof: price, status: "DRAFT"
  }).select("id,slug").single();
  if (error || !book) return NextResponse.json({ error: "book_creation_failed" }, { status: 409 });

  const { error: translationError } = await admin.from("book_translations").insert({
    book_id: book.id, locale: "fr", title, description: description || null
  });
  if (translationError) {
    await admin.from("books").delete().eq("id", book.id);
    return NextResponse.json({ error: "translation_creation_failed" }, { status: 503 });
  }
  await admin.from("admin_audit_logs").insert({
    actor_user_id: auth.user.id, action: "BOOK_CREATED", target_type: "BOOK", target_id: book.id,
    details: { slug: book.slug }
  });
  return NextResponse.json(book, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}
