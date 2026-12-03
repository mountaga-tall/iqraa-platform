import Link from "next/link";
import { notFound } from "next/navigation";
import { signInAction } from "../auth-actions";
import { isLocale } from "@/i18n/config";

const labels = {
  fr: { title: "Heureux de vous retrouver", intro: "Connectez-vous pour retrouver vos ouvrages.", email: "Adresse e-mail", password: "Mot de passe", submit: "Se connecter", register: "Créer un compte", forgot: "Mot de passe oublié ?", error: "Identifiants invalides ou connexion impossible.", success: "Compte créé. Vérifiez votre boîte mail si une confirmation est demandée." },
  en: { title: "Welcome back", intro: "Sign in to access your books.", email: "Email address", password: "Password", submit: "Sign in", register: "Create an account", forgot: "Forgot password?", error: "Invalid credentials or sign-in failed.", success: "Account created. Check your inbox if confirmation is required." },
  ar: { title: "مرحباً بعودتك", intro: "سجّل الدخول للوصول إلى كتبك.", email: "البريد الإلكتروني", password: "كلمة المرور", submit: "تسجيل الدخول", register: "نسيت كلمة المرور؟", forgot: "نسيت كلمة المرور؟", error: "بيانات الدخول غير صحيحة أو تعذّر تسجيل الدخول.", success: "تم إنشاء الحساب. تحقق من بريدك الإلكتروني إذا طُلب التأكيد." }
} as const;

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ error?: string; registered?: string; next?: string }> };
export default async function LoginPage({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const q = await searchParams;
  const t = labels[raw];
  return <main className="auth-page">
    <section className="auth-card">
      <Link className="auth-brand" href={`/${raw}`}>اقرأ <strong>IQRAA</strong></Link>
      <span className="eyebrow">IQRAA</span>
      <h1>{t.title}</h1><p>{t.intro}</p>
      {q.error && <p className="form-error" role="alert">{t.error}</p>}
      {q.registered && <p className="form-success" role="status">{t.success}</p>}
      <form action={signInAction} className="auth-form">
        <input type="hidden" name="locale" value={raw} />
        <input type="hidden" name="next" value={q.next ?? ""} />
        <label>{t.email}<input type="email" name="email" autoComplete="email" required maxLength={320} /></label>
        <label>{t.password}<input type="password" name="password" autoComplete="current-password" required minLength={8} /></label>
        <button className="button button-gold" type="submit">{t.submit}</button>
      </form>
      <Link className="auth-link" href={`/${raw}/register`}>{t.register}</Link><br /><Link className="auth-link" href={`/${raw}/forgot-password`}>{t.forgot}</Link>
    </section>
  </main>;
}
