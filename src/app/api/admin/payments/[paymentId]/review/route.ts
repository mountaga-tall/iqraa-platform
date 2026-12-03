import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ paymentId: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  const { paymentId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(paymentId)) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const session = await createSupabaseServerClient();
  const { data: auth } = await session.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin.from("users").select("role,disabled_at").eq("id", auth.user.id).maybeSingle();
  if (!profile || profile.role !== "ADMIN" || profile.disabled_at) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "invalid_json" }, { status: 400 }); }
  const body = payload as Record<string, unknown>;
  if (typeof body.approve !== "boolean") return NextResponse.json({ error: "decision_required" }, { status: 400 });
  const note = typeof body.note === "string" ? body.note.slice(0, 2000) : null;

  const { data, error } = await admin.rpc("review_payment_submission", {
    p_submission_id: paymentId,
    p_admin_id: auth.user.id,
    p_approve: body.approve,
    p_review_note: note
  });
  if (error) return NextResponse.json({ error: "review_failed" }, { status: 409 });
  return NextResponse.json({ status: data }, { headers: { "Cache-Control": "private, no-store" } });
}
