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
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\\/$/, "");
  const { error } = await supabase.auth.signUp({
    email, password, options: {
      data: { display_name: name },
      ...(appUrl ? { emailRedirectTo: `${appUrl}/${locale}/auth/callback?next=/${locale}/library` } : {})
    }
  });
  if (error) redirect(`/${locale}/register?error=signup`);
  redirect(`/${locale}/login?registered=1`);
}

export async function requestPasswordResetAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) redirect(`/${locale}/forgot-password?error=invalid`);
  const supabase = await createSupabaseServerClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\\/$/, "");
  if (!appUrl) redirect(`/${locale}/forgot-password?error=config`);
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/${locale}/auth/callback?next=/${locale}/reset-password`
  });
  redirect(`/${locale}/forgot-password?sent=${error ? "0" : "1"}`);
}

export async function updatePasswordAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  if (password.length < 10 || password !== confirmation) redirect(`/${locale}/reset-password?error=invalid`);
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login?error=session`);
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect(`/${locale}/reset-password?error=update`);
  redirect(`/${locale}/login?password=updated`);
}

export async function signOutAction(formData: FormData) {
  const localeValue = String(formData.get("locale") ?? "fr");
  const locale = isLocale(localeValue) ? localeValue : "fr";
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect(`/${locale}`);
}
