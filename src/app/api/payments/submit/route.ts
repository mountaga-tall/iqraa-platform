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
  const body = payload as Record<string, unknown>;
  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  const method = body.method === "WAVE" || body.method === "ORANGE_MONEY" ? body.method : null;
  const reference = typeof body.transactionReference === "string" ? body.transactionReference.trim() : "";
  const phone = typeof body.payerPhone === "string" ? body.payerPhone.trim().slice(0, 32) : null;
  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !method || reference.length < 4 || reference.length > 180) {
    return NextResponse.json({ error: "invalid_payment_submission" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("submit_payment_for_order", {
    p_order_id: orderId,
    p_method: method,
    p_transaction_reference: reference,
    p_payer_phone: phone
  });
  if (error || !data) return NextResponse.json({ error: "payment_submission_rejected" }, { status: 400 });
  return NextResponse.json({ submitted: true, paymentSubmissionId: data }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}
