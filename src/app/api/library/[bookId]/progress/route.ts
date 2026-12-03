import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ bookId: string }> };

export async function POST(request: Request, { params }: Context) {
  const { bookId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) return NextResponse.json({ error: "Invalid book." }, { status: 400 });
  try {
    const body = await request.json() as { pageNumber?: number };
    const pageNumber = body.pageNumber;
    if (!Number.isSafeInteger(pageNumber) || !pageNumber || pageNumber < 1) {
      return NextResponse.json({ error: "Invalid page." }, { status: 400 });
    }
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const { data: profile } = await supabase.from("users").select("id, disabled_at").eq("auth_user_id", user.id).maybeSingle();
    if (!profile || profile.disabled_at) return NextResponse.json({ error: "Account unavailable." }, { status: 403 });
    const { data: entitlement } = await supabase.from("library_entitlements")
      .select("id, suspended_at").eq("user_id", profile.id).eq("book_id", bookId).maybeSingle();
    if (!entitlement || entitlement.suspended_at) return NextResponse.json({ error: "Book access denied." }, { status: 403 });
    const { data: pageExists } = await supabase.from("book_pages").select("id").eq("book_id", bookId).eq("page_number", pageNumber).maybeSingle();
    if (!pageExists) return NextResponse.json({ error: "Page not found." }, { status: 404 });
    const { error } = await supabase.from("reading_progress").upsert({
      user_id: profile.id, book_id: bookId, last_page: pageNumber, updated_at: new Date().toISOString()
    }, { onConflict: "user_id,book_id" });
    if (error) return NextResponse.json({ error: "Progress could not be saved." }, { status: 500 });
    return NextResponse.json({ saved: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Progress service unavailable." }, { status: 503 });
  }
}
