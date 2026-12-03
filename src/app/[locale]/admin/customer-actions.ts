"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

export async function setCustomerStatusAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const id = String(formData.get("customerId") ?? "");
  const disable = String(formData.get("disable") ?? "") === "true";
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 500);
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect(`/${locale}/admin/customers`);
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const { error } = await supabase.rpc("iqraa_set_customer_status", { p_customer_id: id, p_disable: disable, p_reason: reason || null });
  redirect(`/${locale}/admin/customers?result=${error ? "error" : "saved"}`);
}
