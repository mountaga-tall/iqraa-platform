"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

export async function signInAction(formData: FormData) {
  const localeValue = String(formData.get("locale") ?? "fr");
  const locale = isLocale(localeValue) ? localeValue : "fr";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    redirect(`/${locale}/login?error=invalid`);
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/${locale}/login?error=credentials`);
  redirect(next.startsWith(`/${locale}/`) ? next : `/${locale}/library`);
}

export async function signUpAction(formData: FormData) {
  const localeValue = String(formData.get("locale") ?? "fr");
  const locale = isLocale(localeValue) ? localeValue : "fr";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim().slice(0, 120);
  const password = String(formData.get("password") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || !name) {
    redirect(`/${locale}/register?error=invalid`);
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email, password, options: { data: { display_name: name } }
  });
  if (error) redirect(`/${locale}/register?error=signup`);
  redirect(`/${locale}/login?registered=1`);
}

export async function signOutAction(formData: FormData) {
  const localeValue = String(formData.get("locale") ?? "fr");
  const locale = isLocale(localeValue) ? localeValue : "fr";
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect(`/${locale}`);
}
