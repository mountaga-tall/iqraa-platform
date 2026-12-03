"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Props = { locale: "fr" | "ar" | "en" };
const labels = {
  fr: { title: "Ajouter un ouvrage", slug: "Identifiant URL", author: "Auteur", bookTitle: "Titre français", description: "Description", language: "Langue originale", price: "Prix en FCFA", create: "Créer le brouillon", busy: "Création…", error: "Impossible de créer l'ouvrage." },
  en: { title: "Add a book", slug: "URL slug", author: "Author", bookTitle: "French title", description: "Description", language: "Original language", price: "Price in XOF", create: "Create draft", busy: "Creating…", error: "Could not create the book." },
  ar: { title: "إضافة كتاب", slug: "معرّف الرابط", author: "المؤلف", bookTitle: "العنوان بالفرنسية", description: "الوصف", language: "اللغة الأصلية", price: "السعر بالفرنك", create: "إنشاء مسودة", busy: "جارٍ الإنشاء…", error: "تعذر إنشاء الكتاب." }
} as const;

export function AdminBookCreate({ locale }: Props) {
  const t = labels[locale];
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/books", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({
        slug: form.get("slug"), authorName: form.get("author"), titleFr: form.get("title"), descriptionFr: form.get("description"), originalLanguage: form.get("language"), priceXof: Number(form.get("price"))
      }) });
      if (!response.ok) throw new Error("create_failed");
      event.currentTarget.reset();
      router.refresh();
    } catch { setError(t.error); }
    finally { setBusy(false); }
  }
  return <form className="iqraa-admin-create" onSubmit={submit}><h2>{t.title}</h2><label>{t.slug}<input name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={180} /></label><label>{t.author}<input name="author" required minLength={2} maxLength={240} /></label><label>{t.bookTitle}<input name="title" required minLength={2} maxLength={300} /></label><label>{t.description}<textarea name="description" rows={3} maxLength={5000} /></label><label>{t.language}<select name="language"><option value="fr">Français</option><option value="ar">العربية</option><option value="en">English</option><option value="und">—</option></select></label><label>{t.price}<input name="price" type="number" min={0} max={100000000} step={1} required /></label>{error && <p className="iqraa-form-error" role="alert">{error}</p>}<button className="button button-gold" disabled={busy}>{busy ? t.busy : t.create}</button></form>;
}
