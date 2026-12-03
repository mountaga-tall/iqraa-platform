"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

export async function markNotificationReadAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const id = String(formData.get("notificationId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect(`/${locale}/notifications`);
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  await supabase.rpc("iqraa_mark_notification_read", { p_notification_id: id });
  redirect(`/${locale}/notifications`);
}
