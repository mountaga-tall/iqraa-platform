import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export default async function RegisterPage({ params }: Props) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  return <main className="iqraa-auth-shell"><Link href={`/${rawLocale}`} className="text-link">{rawLocale === "ar" ? "العودة إلى اقرأ" : rawLocale === "en" ? "Back to IQRAA" : "Retour à IQRAA"}</Link><AuthForm locale={rawLocale} mode="register" /><p>{rawLocale === "ar" ? "لديك حساب بالفعل؟" : rawLocale === "en" ? "Already have an account?" : "Vous avez déjà un compte ?"} <Link href={`/${rawLocale}/login`}>{rawLocale === "ar" ? "تسجيل الدخول" : rawLocale === "en" ? "Sign in" : "Se connecter"}</Link></p></main>;
}
