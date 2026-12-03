import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ bookId: string }> };

export async function POST(_request: Request, { params }: Context) {
  const { bookId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const session = await createSupabaseServerClient();
  const { data: auth } = await session.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin.from("users").select("role,disabled_at").eq("id", auth.user.id).maybeSingle();
  if (!profile || profile.role !== "ADMIN" || profile.disabled_at) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const { data: book } = await admin.from("books").select("id,page_count,source_object_key").eq("id", bookId).eq("status", "DRAFT").maybeSingle();
  if (!book || !book.page_count || !book.source_object_key) return NextResponse.json({ error: "book_not_ready" }, { status: 409 });
  const { data: translations } = await admin.from("book_translations").select("locale").eq("book_id", bookId);
  if (!translations?.some((item) => item.locale === "fr")) return NextResponse.json({ error: "french_translation_required" }, { status: 409 });

  const { error } = await admin.from("books").update({ status: "PUBLISHED", published_at: new Date().toISOString() }).eq("id", bookId);
  if (error) return NextResponse.json({ error: "publish_failed" }, { status: 503 });
  await admin.from("admin_audit_logs").insert({ actor_user_id: auth.user.id, action: "BOOK_PUBLISHED", target_type: "BOOK", target_id: bookId });
  return NextResponse.json({ published: true });
}
