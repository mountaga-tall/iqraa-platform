"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Props = { locale: "fr" | "ar" | "en" };
const label = { fr: "Se déconnecter", en: "Sign out", ar: "تسجيل الخروج" } as const;

export function LogoutButton({ locale }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push(`/${locale}`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }
  return <button className="button button-outline" type="button" onClick={logout} disabled={busy}>{label[locale]}</button>;
}
