"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

export async function savePaymentSettingsAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const { data: profile } = await supabase.from("users").select("role, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!profile || profile.role !== "ADMIN" || profile.disabled_at) redirect(`/${locale}`);
  const wave = String(formData.get("wave") ?? "").trim().slice(0, 2000);
  const orange = String(formData.get("orange") ?? "").trim().slice(0, 2000);
  const email = String(formData.get("supportEmail") ?? "").trim().slice(0, 320);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect(`/${locale}/admin/settings?error=email`);
  const { error } = await supabase.from("payment_settings").upsert({
    id: true, wave_instructions: wave, orange_money_instructions: orange, support_email: email, updated_at: new Date().toISOString()
  }, { onConflict: "id" });
  redirect(`/${locale}/admin/settings?result=${error ? "error" : "saved"}`);
}
