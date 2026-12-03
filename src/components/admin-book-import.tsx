"use client";

import { useState } from "react";

type Props = { bookId: string; locale: "fr" | "ar" | "en" };
const text = {
  fr: { select: "Sélectionner le PDF maître", upload: "Importer et préparer le Flipbook", busy: "Conversion et import…", done: "Ouvrage importé. Les pages sont stockées dans le bucket privé.", error: "Échec de l'import. Vérifiez le PDF et réessayez.", pages: "pages traitées", limit: "Maximum : 400 pages et 50 Mo." },
  en: { select: "Choose the master PDF", upload: "Import and prepare Flipbook", busy: "Converting and uploading…", done: "Book imported. Pages are stored in the private bucket.", error: "Import failed. Check the PDF and try again.", pages: "pages processed", limit: "Maximum: 400 pages and 50 MB." },
  ar: { select: "اختر ملف PDF الأصلي", upload: "استيراد وتجهيز الكتاب", busy: "جارٍ التحويل والرفع…", done: "تم استيراد الكتاب. الصفحات محفوظة في مساحة خاصة.", error: "فشل الاستيراد. تحقق من الملف وحاول مجددًا.", pages: "صفحات تمت معالجتها", limit: "الحد الأقصى: 400 صفحة و50 ميغابايت." }
} as const;

export function AdminBookImport({ bookId, locale }: Props) {
  const t = text[locale];
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function importBook() {
    if (!file) return;
    setBusy(true); setProgress(0); setMessage(""); setError("");
    try {
      const sourceForm = new FormData();
      sourceForm.append("file", file);
      const sourceResponse = await fetch(`/api/admin/books/${bookId}/import?kind=source`, { method: "POST", body: sourceForm, credentials: "same-origin" });
      if (!sourceResponse.ok) throw new Error("source_upload_failed");

      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
      if (pdf.numPages < 1 || pdf.numPages > 400) throw new Error("page_limit");
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(1.8, 1800 / Math.max(base.width, base.height));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("canvas_unavailable");
        await page.render({ canvas, canvasContext: context, viewport }).promise;
        const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("image_conversion_failed")), "image/webp", 0.86));
        const pageForm = new FormData();
        pageForm.append("file", blob, `${pageNumber}.webp`);
        pageForm.append("page", String(pageNumber));
        const response = await fetch(`/api/admin/books/${bookId}/import?kind=page`, { method: "POST", body: pageForm, credentials: "same-origin" });
        if (!response.ok) throw new Error("page_upload_failed");
        setProgress(pageNumber);
        canvas.width = 0; canvas.height = 0;
      }
      const complete = await fetch(`/api/admin/books/${bookId}/import?kind=complete`, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ pageCount: pdf.numPages }) });
      if (!complete.ok) throw new Error("finalize_failed");
      setMessage(t.done);
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }

  return <div className="iqraa-admin-import"><label>{t.select}<input type="file" accept="application/pdf,.pdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} disabled={busy} /></label><p>{t.limit}</p><button className="button button-gold" type="button" disabled={!file || busy} onClick={importBook}>{busy ? t.busy : t.upload}</button>{busy && <p role="status">{progress} {t.pages}</p>}{message && <p className="iqraa-form-success" role="status">{message}</p>}{error && <p className="iqraa-form-error" role="alert">{error}</p>}</div>;
}
