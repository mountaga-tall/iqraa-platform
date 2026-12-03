"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type AuthFormProps = { locale: "fr" | "ar" | "en"; mode: "login" | "register" };

const copy = {
  fr: { email: "Adresse e-mail", password: "Mot de passe", name: "Nom complet", login: "Se connecter", register: "Créer mon compte", working: "Veuillez patienter…", loginTitle: "Ravi de vous retrouver", registerTitle: "Créer votre espace IQRAA", checkEmail: "Vérifiez votre boîte e-mail pour confirmer votre inscription.", genericError: "Impossible de continuer. Vérifiez vos informations et réessayez.", noConfig: "La connexion sécurisée sera disponible après configuration de la plateforme." },
  en: { email: "Email address", password: "Password", name: "Full name", login: "Sign in", register: "Create my account", working: "Please wait…", loginTitle: "Welcome back", registerTitle: "Create your IQRAA account", checkEmail: "Check your inbox to confirm your registration.", genericError: "Unable to continue. Check your details and try again.", noConfig: "Secure sign-in will be available after platform configuration." },
  ar: { email: "البريد الإلكتروني", password: "كلمة المرور", name: "الاسم الكامل", login: "تسجيل الدخول", register: "إنشاء حساب", working: "يرجى الانتظار…", loginTitle: "مرحبًا بعودتك", registerTitle: "أنشئ حسابك في اقرأ", checkEmail: "تحقق من بريدك الإلكتروني لتأكيد التسجيل.", genericError: "تعذر إكمال العملية. تحقق من البيانات وحاول مجددًا.", noConfig: "سيتم تفعيل تسجيل الدخول الآمن بعد إعداد المنصة." }
} as const;

export function AuthForm({ locale, mode }: AuthFormProps) {
  const t = copy[locale];
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();

    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "register") {
        const { error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name }, emailRedirectTo: `${window.location.origin}/auth/callback?next=/${locale}/account` }
        });
        if (authError) throw authError;
        setMessage(t.checkEmail);
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        router.push(`/${locale}/account`);
        router.refresh();
      }
    } catch {
      setError(t.genericError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="iqraa-auth-form" onSubmit={submit}>
      <h1>{mode === "login" ? t.loginTitle : t.registerTitle}</h1>
      {mode === "register" && <label>{t.name}<input name="name" type="text" autoComplete="name" required minLength={2} maxLength={160} /></label>}
      <label>{t.email}<input name="email" type="email" autoComplete="email" required maxLength={320} /></label>
      <label>{t.password}<input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={8} maxLength={128} /></label>
      {error && <p role="alert" className="iqraa-form-error">{error}</p>}
      {message && <p role="status" className="iqraa-form-success">{message}</p>}
      <button className="button button-gold" type="submit" disabled={busy}>{busy ? t.working : mode === "login" ? t.login : t.register}</button>
    </form>
  );
}
