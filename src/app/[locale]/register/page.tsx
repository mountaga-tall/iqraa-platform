import Link from "next/link";
import { notFound } from "next/navigation";
import { signUpAction } from "../auth-actions";
import { isLocale } from "@/i18n/config";

const labels = {
  fr: { title: "Créer votre compte", intro: "Votre bibliothèque IQRAA vous accompagnera partout.", name: "Nom complet", email: "Adresse e-mail", password: "Mot de passe (10 caractères minimum)", submit: "Créer mon compte", login: "J'ai déjà un compte", error: "Vérifiez les champs et réessayez." },
  en: { title: "Create your account", intro: "Your IQRAA library, wherever you go.", name: "Full name", email: "Email address", password: "Password (at least 10 characters)", submit: "Create account", login: "I already have an account", error: "Check the fields and try again." },
  ar: { title: "إنشاء حسابك", intro: "مكتبة IQRAA معك أينما كنت.", name: "الاسم الكامل", email: "البريد الإلكتروني", password: "كلمة المرور (10 أحرف على الأقل)", submit: "إنشاء الحساب", login: "لدي حساب بالفعل", error: "تحقق من البيانات وحاول مرة أخرى." }
} as const;

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ error?: string }> };
export default async function RegisterPage({ params, searchParams }: Props) {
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
      <form action={signUpAction} className="auth-form">
        <input type="hidden" name="locale" value={raw} />
        <label>{t.name}<input type="text" name="name" autoComplete="name" required maxLength={120} /></label>
        <label>{t.email}<input type="email" name="email" autoComplete="email" required maxLength={320} /></label>
        <label>{t.password}<input type="password" name="password" autoComplete="new-password" required minLength={10} /></label>
        <button className="button button-gold" type="submit">{t.submit}</button>
      </form>
      <Link className="auth-link" href={`/${raw}/login`}>{t.login}</Link>
    </section>
  </main>;
}
