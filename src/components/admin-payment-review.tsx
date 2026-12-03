"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = { paymentId: string; locale: "fr" | "ar" | "en" };
const text = {
  fr: { approve: "Confirmer le paiement", reject: "Rejeter", busy: "Traitement…", note: "Note (facultative)", error: "La décision n'a pas été enregistrée." },
  en: { approve: "Approve payment", reject: "Reject", busy: "Processing…", note: "Note (optional)", error: "The decision could not be saved." },
  ar: { approve: "تأكيد الدفع", reject: "رفض", busy: "جارٍ التنفيذ…", note: "ملاحظة (اختيارية)", error: "تعذر حفظ القرار." }
} as const;

export function AdminPaymentReview({ paymentId, locale }: Props) {
  const t = text[locale];
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function review(approve: boolean) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/admin/payments/${paymentId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ approve, note })
      });
      if (!response.ok) throw new Error("review_failed");
      router.refresh();
    } catch {
      setError(t.error);
    } finally { setBusy(false); }
  }

  return <div className="iqraa-admin-review"><label>{t.note}<input value={note} onChange={(event) => setNote(event.target.value)} maxLength={2000} /></label><div><button type="button" className="button button-gold" disabled={busy} onClick={() => review(true)}>{busy ? t.busy : t.approve}</button> <button type="button" className="button button-outline" disabled={busy} onClick={() => review(false)}>{t.reject}</button></div>{error && <p className="iqraa-form-error" role="alert">{error}</p>}</div>;
}
