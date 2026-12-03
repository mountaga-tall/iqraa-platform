"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

export async function updateProfileAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const displayName = String(formData.get("displayName") ?? "").trim();
  if (displayName.length < 2 || displayName.length > 160) redirect(`/${locale}/profile?error=invalid`);
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const { error } = await supabase.rpc("iqraa_update_profile", { p_display_name: displayName });
  redirect(`/${locale}/profile?result=${error ? "error" : "saved"}`);
}
