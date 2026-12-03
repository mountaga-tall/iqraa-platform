import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";
import { updateProfileAction } from "./profile-actions";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ result?: string; error?: string }> };
export const dynamic = "force-dynamic";

export default async function ProfilePage({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const q = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${raw}/login`);
  const { data: profile } = await supabase.from("users").select("display_name, email, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!profile || profile.disabled_at) redirect(`/${raw}/login`);
  const en = raw === "en";
  const ar = raw === "ar";
  const text = {
    title: ar ? "ملفي الشخصي" : en ? "My profile" : "Mon profil",
    name: ar ? "الاسم المعروض" : en ? "Display name" : "Nom affiché",
    email: ar ? "البريد الإلكتروني" : en ? "Email" : "Adresse e-mail",
    save: ar ? "حفظ التغييرات" : en ? "Save changes" : "Enregistrer",
    password: ar ? "تغيير كلمة المرور" : en ? "Change password" : "Changer le mot de passe",
    saved: ar ? "تم حفظ الملف الشخصي." : en ? "Profile saved." : "Profil enregistré.",
    error: ar ? "تعذر حفظ التغييرات." : en ? "Could not save changes." : "Impossible d’enregistrer les modifications."
  };
  return <main className="container library-page">
    <Link className="auth-link" href={`/${raw}/library`}>← {ar ? "مكتبتي" : en ? "My library" : "Ma bibliothèque"}</Link>
    <span className="eyebrow">IQRAA</span><h1>{text.title}</h1>
    {q.result === "saved" && <p className="form-success" role="status">{text.saved}</p>}
    {q.error && <p className="form-error" role="alert">{text.error}</p>}
    <section className="auth-card profile-card">
      <form action={updateProfileAction} className="auth-form">
        <input type="hidden" name="locale" value={raw} />
        <label>{text.name}<input name="displayName" defaultValue={profile.display_name ?? ""} required minLength={2} maxLength={160} /></label>
        <label>{text.email}<input value={profile.email ?? user.email ?? ""} readOnly /></label>
        <button className="button button-gold" type="submit">{text.save}</button>
      </form>
      <Link className="auth-link" href={`/${raw}/forgot-password`}>{text.password}</Link>
    </section>
  </main>;
}
