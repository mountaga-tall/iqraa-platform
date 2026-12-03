"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

export async function createOrderAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const bookId = String(formData.get("bookId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) redirect(`/${locale}`);
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?next=/${locale}/checkout/${bookId}`);
  const { data, error } = await supabase.rpc("iqraa_create_order", { p_book_id: bookId });
  if (error || !data?.[0]?.order_id) redirect(`/${locale}?checkout=error`);
  redirect(`/${locale}/checkout/${data[0].order_id}`);
}

export async function submitPaymentAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const orderId = String(formData.get("orderId") ?? "");
  const method = String(formData.get("method") ?? "");
  const reference = String(formData.get("reference") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !["WAVE", "ORANGE_MONEY"].includes(method) || reference.length < 4) {
    redirect(`/${locale}/checkout/${orderId}?error=invalid`);
  }
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const { error } = await supabase.rpc("iqraa_submit_payment", {
    p_order_id: orderId, p_method: method, p_reference: reference, p_phone: phone || null,
    p_proof_key: String(formData.get("proofKey") ?? "") || null
  });
  if (error) redirect(`/${locale}/checkout/${orderId}?error=submit`);
  redirect(`/${locale}/checkout/${orderId}?submitted=1`);
}

export async function reviewPaymentAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const submissionId = String(formData.get("submissionId") ?? "");
  const approve = String(formData.get("approve") ?? "") === "true";
  const note = String(formData.get("note") ?? "").slice(0, 1000);
  if (!/^[0-9a-f-]{36}$/i.test(submissionId)) redirect(`/${locale}/admin/payments`);
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const { error } = await supabase.rpc("iqraa_review_payment", {
    p_submission_id: submissionId, p_approve: approve, p_note: note
  });
  redirect(`/${locale}/admin/payments?result=${error ? "error" : "saved"}`);
}
