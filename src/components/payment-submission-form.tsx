"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Props = { orderId: string; locale: "fr" | "ar" | "en"; waveLabel: string; orangeLabel: string };
const text = {
  fr: { method: "Moyen de paiement", wave: "Wave", orange: "Orange Money", ref: "Référence de transaction", phone: "Téléphone utilisé (facultatif)", send: "Envoyer pour vérification", busy: "Envoi…", note: "Après votre transfert, indiquez la référence exacte. L'accès au livre sera accordé uniquement après vérification réelle du paiement par IQRAA.", error: "La soumission n'a pas pu être enregistrée. Vérifiez la référence et réessayez.", success: "Votre paiement a été transmis pour vérification. Votre accès sera activé après validation." },
  en: { method: "Payment method", wave: "Wave", orange: "Orange Money", ref: "Transaction reference", phone: "Phone used (optional)", send: "Submit for review", busy: "Submitting…", note: "After the transfer, enter the exact transaction reference. Access is granted only after IQRAA verifies the payment.", error: "We could not submit the payment. Check the reference and try again.", success: "Your payment has been submitted for review. Access will be enabled after approval." },
  ar: { method: "طريقة الدفع", wave: "Wave", orange: "Orange Money", ref: "مرجع المعاملة", phone: "رقم الهاتف المستخدم (اختياري)", send: "إرسال للمراجعة", busy: "جارٍ الإرسال…", note: "بعد التحويل، أدخل مرجع المعاملة بدقة. لن يتم منح الوصول إلا بعد تحقق اقرأ من الدفع.", error: "تعذر إرسال الدفع. تحقق من المرجع وحاول مجددًا.", success: "تم إرسال الدفع للمراجعة. سيتم تفعيل الوصول بعد الموافقة." }
} as const;

export function PaymentSubmissionForm({ orderId, locale, waveLabel, orangeLabel }: Props) {
  const t = text[locale];
  const router = useRouter();
  const [method, setMethod] = useState<"WAVE" | "ORANGE_MONEY">("WAVE");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/payments/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ orderId, method, transactionReference: String(form.get("reference") ?? ""), payerPhone: String(form.get("phone") ?? "") })
      });
      if (!response.ok) throw new Error("submit_failed");
      setSuccess(t.success);
      router.refresh();
    } catch {
      setError(t.error);
    } finally { setBusy(false); }
  }

  return (
    <form className="iqraa-payment-form" onSubmit={submit}>
      <label>{t.method}<select value={method} onChange={(event) => setMethod(event.target.value as "WAVE" | "ORANGE_MONEY")}><option value="WAVE">{t.wave}</option><option value="ORANGE_MONEY">{t.orange}</option></select></label>
      <div className="iqraa-payment-info">{method === "WAVE" ? waveLabel : orangeLabel}<br />{t.note}</div>
      <label>{t.ref}<input name="reference" required minLength={4} maxLength={180} autoComplete="off" /></label>
      <label>{t.phone}<input name="phone" type="tel" maxLength={32} autoComplete="tel" /></label>
      {error && <p className="iqraa-form-error" role="alert">{error}</p>}
      {success && <p className="iqraa-form-success" role="status">{success}</p>}
      <button className="button button-gold" type="submit" disabled={busy}>{busy ? t.busy : t.send}</button>
    </form>
  );
}
