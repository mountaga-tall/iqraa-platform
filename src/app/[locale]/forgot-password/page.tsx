import Link from "next/link";
import { notFound } from "next/navigation";
import { requestPasswordResetAction } from "../auth-actions";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ sent?: string; error?: string }> };
export default async function ForgotPasswordPage({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const q = await searchParams;
  const ar = raw === "ar";
  const en = raw === "en";
  const text = {
    title: ar ? "استعادة كلمة المرور" : en ? "Reset your password" : "Réinitialiser le mot de passe",
    intro: ar ? "أدخل بريدك الإلكتروني لتلقي رابط آمن." : en ? "Enter your email to receive a secure reset link." : "Saisissez votre e-mail pour recevoir un lien sécurisé.",
    email: ar ? "البريد الإلكتروني" : en ? "Email address" : "Adresse e-mail",
    submit: ar ? "إرسال الرابط" : en ? "Send reset link" : "Envoyer le lien",
    sent: ar ? "إذا كان الحساب موجوداً، فستصلك رسالة لإعادة تعيين كلمة المرور." : en ? "If the account exists, a password reset email will be sent." : "Si le compte existe, un e-mail de réinitialisation sera envoyé.",
    error: ar ? "تعذّر إرسال الرابط. تحقق من الإعدادات وحاول مجدداً." : en ? "Could not send the link. Check settings and try again." : "Impossible d'envoyer le lien. Vérifiez la configuration et réessayez."
  };
  return <main className="auth-page"><section className="auth-card">
    <Link className="auth-brand" href={`/${raw}`}>اقرأ <strong>IQRAA</strong></Link>
    <span className="eyebrow">IQRAA</span><h1>{text.title}</h1><p>{text.intro}</p>
    {q.sent === "1" && <p className="form-success" role="status">{text.sent}</p>}
    {q.error && <p className="form-error" role="alert">{text.error}</p>}
    <form action={requestPasswordResetAction} className="auth-form">
      <input type="hidden" name="locale" value={raw} />
      <label>{text.email}<input name="email" type="email" required maxLength={320} autoComplete="email" /></label>
      <button className="button button-gold" type="submit">{text.submit}</button>
    </form>
  </section></main>;
}
