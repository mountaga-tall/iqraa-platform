"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

export async function setEntitlementStatusAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const id = String(formData.get("entitlementId") ?? "");
  const suspend = String(formData.get("suspend") ?? "") === "true";
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 500);
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect(`/${locale}/admin/access`);
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const { error } = await supabase.rpc("iqraa_set_entitlement_status", {
    p_entitlement_id: id, p_suspend: suspend, p_reason: reason || null
  });
  redirect(`/${locale}/admin/access?result=${error ? "error" : "saved"}`);
}
