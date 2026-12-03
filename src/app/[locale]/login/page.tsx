import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { isLocale } from "@/i18n/config";

type Props = { params: Promise<{ locale: string }> };

export default async function LoginPage({ params }: Props) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  return <main className="iqraa-auth-shell"><Link href={`/${rawLocale}`} className="text-link">{rawLocale === "ar" ? "العودة إلى اقرأ" : rawLocale === "en" ? "Back to IQRAA" : "Retour à IQRAA"}</Link><AuthForm locale={rawLocale} mode="login" /><p>{rawLocale === "ar" ? "ليس لديك حساب؟" : rawLocale === "en" ? "New to IQRAA?" : "Pas encore de compte ?"} <Link href={`/${rawLocale}/register`}>{rawLocale === "ar" ? "إنشاء حساب" : rawLocale === "en" ? "Create an account" : "Créer un compte"}</Link></p></main>;
}
