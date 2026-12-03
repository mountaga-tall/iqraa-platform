import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  const bookId = typeof payload === "object" && payload !== null && "bookId" in payload ? String((payload as { bookId: unknown }).bookId) : "";
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) return NextResponse.json({ error: "invalid_book" }, { status: 400 });

  const { data, error } = await supabase.rpc("create_order_for_book", { p_book_id: bookId }).single();
  if (error || !data) return NextResponse.json({ error: "order_unavailable" }, { status: 400 });
  return NextResponse.json(data, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}
