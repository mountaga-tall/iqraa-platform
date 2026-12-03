"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Props = { bookId: string; title: string };
type PdfOutlineNode = { title: string; dest: string | unknown[] | null; items?: PdfOutlineNode[] };

function blobFromCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Page rendering failed.")), "image/webp", 0.88);
  });
}

export function BookImporter({ bookId, title }: Props) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);

  async function importPdf(formData: FormData) {
    const file = formData.get("pdf");
    if (!(file instanceof File) || (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf"))) {
      setStatus("Choisissez un fichier PDF valide.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setStatus("Le PDF dépasse la limite de 50 Mo.");
      return;
    }

    setBusy(true);
    setProgress(0);
    setStatus("Lecture du PDF…");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Session administrateur expirée.");

      const sourceKey = `${bookId}/source-${Date.now()}.pdf`;
      const sourceUpload = await supabase.storage.from("book-sources").upload(sourceKey, file, {
        contentType: "application/pdf", upsert: false
      });
      if (sourceUpload.error) throw sourceUpload.error;

      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const pdfDocument = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const outline = await pdfDocument.getOutline() as PdfOutlineNode[] | null;
      const toc: { title: string; page: number }[] = [];
      for (const item of outline ?? []) {
        try {
          const destination = Array.isArray(item.dest) ? item.dest : typeof item.dest === "string" ? await pdfDocument.getDestination(item.dest) as unknown[] | null : null;
          if (destination?.[0]) {
            const pageIndex = await pdfDocument.getPageIndex(destination[0] as Parameters<typeof pdfDocument.getPageIndex>[0]);
            if (pageIndex >= 0) toc.push({ title: item.title, page: pageIndex + 1 });
          }
        } catch {
          // Ignore malformed outline entries; the page sequence remains readable.
        }
      }
      const pageRows: { book_id: string; page_number: number; object_key: string; width: number; height: number }[] = [];
      let coverKey = "";

      for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
        const pdfPage = await pdfDocument.getPage(pageNumber);
        const viewport = pdfPage.getViewport({ scale: 1.45 });
        const canvas = window.document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas indisponible.");
        await pdfPage.render({ canvasContext: context, viewport }).promise;
        const imageBlob = await blobFromCanvas(canvas);
        const objectKey = `${bookId}/page-${String(pageNumber).padStart(4, "0")}.webp`;
        if (pageNumber === 1) {
          coverKey = `${bookId}/cover.webp`;
          const coverUpload = await supabase.storage.from("book-covers").upload(coverKey, imageBlob, { contentType: "image/webp", upsert: true });
          if (coverUpload.error) throw coverUpload.error;
        }
        const upload = await supabase.storage.from("book-pages").upload(objectKey, imageBlob, {
          contentType: "image/webp", upsert: true
        });
        if (upload.error) throw upload.error;
        pageRows.push({
          book_id: bookId, page_number: pageNumber, object_key: objectKey,
          width: canvas.width, height: canvas.height
        });
        setProgress(Math.round((pageNumber / pdfDocument.numPages) * 100));
        canvas.width = 0;
        canvas.height = 0;
        pdfPage.cleanup();
      }

      const removeOld = await supabase.from("book_pages").delete().eq("book_id", bookId);
      if (removeOld.error) throw removeOld.error;
      const inserted = await supabase.from("book_pages").insert(pageRows);
      if (inserted.error) throw inserted.error;
      const updated = await supabase.from("books").update({
        source_object_key: sourceKey, cover_object_key: coverKey, page_count: pdfDocument.numPages, toc
      }).eq("id", bookId);
      if (updated.error) throw updated.error;
      setStatus(`Import terminé : ${pdfDocument.numPages} pages converties et stockées en privé.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Import impossible. Vérifiez les paramètres Supabase.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="book-importer" action={importPdf}>
    <strong>Préparer le Flipbook · {title}</strong>
    <label>PDF original (50 Mo maximum)
      <input type="file" name="pdf" accept="application/pdf,.pdf" required disabled={busy} />
    </label>
    <button className="button button-small button-outline" type="submit" disabled={busy}>
      {busy ? `Conversion… ${progress}%` : "Importer et convertir les pages"}
    </button>
    {status && <p className="import-status" role="status">{status}</p>}
  </form>;
}
