"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = { bookId: string; locale: "fr" | "ar" | "en" };
const copy = { fr: { publish: "Publier", busy: "Publication…", error: "Impossible de publier : vérifiez le PDF, les pages et la traduction française." }, en: { publish: "Publish", busy: "Publishing…", error: "Cannot publish: check the PDF, pages and French translation." }, ar: { publish: "نشر", busy: "جارٍ النشر…", error: "تعذر النشر: تحقق من الملف والصفحات والترجمة الفرنسية." } } as const;

export function AdminBookPublish({ bookId, locale }: Props) {
  const t = copy[locale];
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function publish() {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/admin/books/${bookId}/publish`, { method: "POST", credentials: "same-origin" });
      if (!response.ok) throw new Error("publish_failed");
      router.refresh();
    } catch { setError(t.error); }
    finally { setBusy(false); }
  }
  return <div><button className="button button-outline" type="button" onClick={publish} disabled={busy}>{busy ? t.busy : t.publish}</button>{error && <p className="iqraa-form-error" role="alert">{error}</p>}</div>;
}
