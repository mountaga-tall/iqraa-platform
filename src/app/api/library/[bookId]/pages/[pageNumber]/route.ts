import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ bookId: string; pageNumber: string }> };

export async function GET(_request: NextRequest, { params }: Context) {
  const { bookId, pageNumber: rawPage } = await params;
  const page = Number(rawPage);
  if (!/^[0-9a-f-]{36}$/i.test(bookId) || !Number.isSafeInteger(page) || page < 1) {
    return NextResponse.json({ error: "Invalid page." }, { status: 400 });
  }
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const { data: profile } = await supabase.from("users").select("id, disabled_at").eq("auth_user_id", user.id).maybeSingle();
    if (!profile || profile.disabled_at) return NextResponse.json({ error: "Account unavailable." }, { status: 403 });
    const { data: entitlement } = await supabase.from("library_entitlements")
      .select("id, suspended_at").eq("user_id", profile.id).eq("book_id", bookId).maybeSingle();
    if (!entitlement || entitlement.suspended_at) return NextResponse.json({ error: "Book access denied." }, { status: 403 });
    const { data: pageRow } = await supabase.from("book_pages")
      .select("object_key").eq("book_id", bookId).eq("page_number", page).maybeSingle();
    if (!pageRow) return NextResponse.json({ error: "Page not found." }, { status: 404 });
    const { data, error } = await supabase.storage.from("book-pages").createSignedUrl(pageRow.object_key, 60);
    if (error || !data?.signedUrl) return NextResponse.json({ error: "Page unavailable." }, { status: 503 });
    return NextResponse.redirect(data.signedUrl, {
      status: 307,
      headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" }
    });
  } catch {
    return NextResponse.json({ error: "Reader service unavailable." }, { status: 503 });
  }
}
