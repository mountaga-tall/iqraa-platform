import Link from "next/link";
import { notFound } from "next/navigation";
import { updatePasswordAction } from "../auth-actions";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ error?: string }> };
export default async function ResetPasswordPage({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const q = await searchParams;
  const en = raw === "en";
  const ar = raw === "ar";
  const text = {
    title: ar ? "تعيين كلمة مرور جديدة" : en ? "Choose a new password" : "Choisir un nouveau mot de passe",
    password: ar ? "كلمة المرور الجديدة (10 أحرف على الأقل)" : en ? "New password (at least 10 characters)" : "Nouveau mot de passe (10 caractères minimum)",
    confirmation: ar ? "تأكيد كلمة المرور" : en ? "Confirm password" : "Confirmer le mot de passe",
    submit: ar ? "حفظ كلمة المرور" : en ? "Save password" : "Enregistrer le mot de passe",
    error: ar ? "الرابط غير صالح أو انتهت صلاحيته، أو أن كلمتي المرور غير متطابقتين." : en ? "The link is invalid or expired, or the passwords do not match." : "Lien invalide ou expiré, ou les mots de passe ne correspondent pas."
  };
  return <main className="auth-page"><section className="auth-card">
    <Link className="auth-brand" href={`/${raw}`}>اقرأ <strong>IQRAA</strong></Link>
    <span className="eyebrow">IQRAA</span><h1>{text.title}</h1>
    {q.error && <p className="form-error" role="alert">{text.error}</p>}
    <form action={updatePasswordAction} className="auth-form">
      <input type="hidden" name="locale" value={raw} />
      <label>{text.password}<input type="password" name="password" required minLength={10} autoComplete="new-password" /></label>
      <label>{text.confirmation}<input type="password" name="confirmation" required minLength={10} autoComplete="new-password" /></label>
      <button className="button button-gold" type="submit">{text.submit}</button>
    </form>
  </section></main>;
}
