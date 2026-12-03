import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type RouteContext = { params: Promise<{ bookId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { bookId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) {
    return NextResponse.json({ error: "Invalid book identifier." }, { status: 400 });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const { data: profile } = await supabase
      .from("users")
      .select("id, disabled_at")
      .eq("auth_user_id", user.id)
      .maybeSingle();
    if (!profile || profile.disabled_at) return NextResponse.json({ error: "Account unavailable." }, { status: 403 });

    const { data: entitlement } = await supabase
      .from("library_entitlements")
      .select("id, suspended_at")
      .eq("user_id", profile.id)
      .eq("book_id", bookId)
      .maybeSingle();
    if (!entitlement || entitlement.suspended_at) return NextResponse.json({ error: "Book access denied." }, { status: 403 });

    const { data: book } = await supabase
      .from("books")
      .select("id, status, book_pages(page_number, object_key)")
      .eq("id", bookId)
      .maybeSingle();
    if (!book) return NextResponse.json({ error: "Book not found." }, { status: 404 });

    const pageRows = (book.book_pages ?? []) as { page_number: number; object_key: string }[];
    pageRows.sort((a, b) => a.page_number - b.page_number);
    const pages = await Promise.all(pageRows.map(async (row) => {
      const { data, error } = await supabase.storage.from("book-pages").createSignedUrl(row.object_key, 3600);
      if (error || !data?.signedUrl) throw new Error("Unable to authorize a page resource.");
      return { pageNumber: row.page_number, url: data.signedUrl };
    }));

    return NextResponse.json({ bookId, pages }, {
      headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" }
    });
  } catch {
    return NextResponse.json({ error: "Reader service is not configured." }, { status: 503 });
  }
}
