"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Props = {
  locale: string;
  orderId: string;
  labels: { method: string; reference: string; phone: string; proof: string; submit: string; help: string };
  action: (formData: FormData) => Promise<void>;
};

export function PaymentSubmissionForm({ locale, orderId, labels, action }: Props) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  async function submit(formData: FormData) {
    setBusy(true);
    setStatus("");
    try {
      const file = formData.get("proof");
      if (file instanceof File && file.size > 0) {
        const mime = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "");
        const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
        if (!allowed.includes(mime) || file.size > 5 * 1024 * 1024) {
          setStatus("Preuve invalide : image ou PDF, 5 Mo maximum.");
          setBusy(false);
          return;
        }
        const supabase = createSupabaseBrowserClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expirée. Reconnectez-vous.");
        const safeName = file.name.replace(/[^a-z0-9._-]/gi, "_").slice(-80);
        const proofKey = `${user.id}/${orderId}/${Date.now()}-${safeName}`;
        const upload = await supabase.storage.from("payment-proofs").upload(proofKey, file, {
          contentType: mime, upsert: false
        });
        if (upload.error) throw upload.error;
        formData.set("proofKey", proofKey);
      }
      await action(formData);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Impossible d’envoyer la référence.");
      setBusy(false);
    }
  }

  return <form action={submit} className="auth-form">
    <input type="hidden" name="locale" value={locale} /><input type="hidden" name="orderId" value={orderId} />
    <label>{labels.method}<select name="method" required defaultValue="WAVE"><option value="WAVE">Wave</option><option value="ORANGE_MONEY">Orange Money</option></select></label>
    <label>{labels.reference}<input name="reference" required minLength={4} maxLength={180} /></label>
    <label>{labels.phone}<input name="phone" type="tel" maxLength={32} /></label>
    <label>{labels.proof}<input name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" /></label>
    <p className="form-help">{labels.help}</p>
    {status && <p className="form-error" role="alert">{status}</p>}
    <button className="button button-gold" type="submit" disabled={busy}>{busy ? "Envoi…" : labels.submit}</button>
  </form>;
}
