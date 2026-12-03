"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = { bookId: string; locale: "fr" | "ar" | "en" };
const text = { fr: { buy: "Acheter cet ouvrage", busy: "Création de la commande…", error: "Connectez-vous pour continuer." }, en: { buy: "Buy this book", busy: "Creating your order…", error: "Please sign in to continue." }, ar: { buy: "شراء هذا الكتاب", busy: "جارٍ إنشاء الطلب…", error: "يرجى تسجيل الدخول للمتابعة." } } as const;

export function BuyBookButton({ bookId, locale }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function buy() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ bookId }) });
      if (response.status === 401) { router.push(`/${locale}/login`); return; }
      const result = await response.json();
      if (!response.ok || !result.order_id) throw new Error("order_failed");
      router.push(`/${locale}/checkout/${result.order_id}`);
    } catch {
      setError(text[locale].error);
    } finally {
      setBusy(false);
    }
  }

  return <div><button className="button button-gold" type="button" onClick={buy} disabled={busy}>{busy ? text[locale].busy : text[locale].buy}</button>{error && <p role="alert" className="iqraa-form-error">{error}</p>}</div>;
}
