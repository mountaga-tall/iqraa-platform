import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";
import { BookImporter } from "@/components/admin/book-importer";
import { createBookAction, publishBookAction } from "../catalogue-actions";

type AdminBook = { id: string; slug: string; status: string; price_xof: number; book_translations: { locale: string; title: string }[] | null; book_pages: { id: string }[] | null };

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ error?: string; created?: string; result?: string }> };
export default async function AdminCataloguePage({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const q = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${raw}/login`);
  const { data: profile } = await supabase.from("users").select("id, role, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!profile || profile.role !== "ADMIN" || profile.disabled_at) notFound();
  const { data: books } = await supabase.from("books")
    .select("id, slug, status, price_xof, page_count, book_translations(locale, title), book_pages(id)")
    .order("created_at", { ascending: false });
  return <main className="container admin-page">
    <span className="eyebrow">IQRAA · Administration</span><h1>Catalogue et Flipbooks</h1>
    <p>Créez les ouvrages, importez le PDF maître dans le stockage privé, convertissez chaque page en image privée, puis publiez après contrôle.</p>
    {q.error && <p className="form-error" role="alert">Action impossible : {q.error}</p>}
    {q.created && <p className="form-success" role="status">Ouvrage créé en brouillon.</p>}
    {q.result === "published" && <p className="form-success" role="status">Ouvrage publié.</p>}
    <section className="admin-create-card">
      <h2>Ajouter un ouvrage</h2>
      <form action={createBookAction} className="admin-book-form">
        <input type="hidden" name="locale" value={raw} />
        <label>Identifiant URL (slug)<input name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={180} /></label>
        <label>Auteur<input name="author" required maxLength={240} /></label>
        <label>Prix en FCFA<input name="price" type="number" min="0" step="1" required /></label>
        <label>Langue originale<select name="originalLanguage" defaultValue="fr"><option value="fr">Français</option><option value="ar">Arabe</option><option value="en">Anglais</option><option value="und">Autre</option></select></label>
        {(["fr","ar","en"] as const).map((lang) => <fieldset key={lang}>
          <legend>{lang === "fr" ? "Français" : lang === "ar" ? "العربية" : "English"}</legend>
          <label>Titre<input name={`title_${lang}`} required maxLength={300} /></label>
          <label>Description<textarea name={`description_${lang}`} rows={3} maxLength={4000} /></label>
        </fieldset>)}
        <button className="button button-gold" type="submit">Créer le brouillon</button>
      </form>
    </section>
    <section className="admin-books">
      <h2>Ouvrages enregistrés</h2>
      {!books?.length ? <p>Aucun ouvrage.</p> : (books as AdminBook[]).map((book) => {
        const translations = (book.book_translations as { locale: string; title: string }[] | null) ?? [];
        const pages = ((book.book_pages as { id: string }[] | null) ?? []).length;
        const title = translations.find((item) => item.locale === raw)?.title ?? translations[0]?.title ?? book.slug;
        return <article className="admin-book" key={book.id}>
          <div className="admin-book-heading"><div><strong>{title}</strong><p>{book.slug} · {book.price_xof} FCFA · {pages} pages · {book.status}</p></div>
            <form action={publishBookAction}><input type="hidden" name="locale" value={raw} /><input type="hidden" name="bookId" value={book.id} /><button className="button button-small button-outline" type="submit" disabled={book.status === "PUBLISHED"}>Publier</button></form>
          </div>
          <BookImporter bookId={book.id} title={title} />
        </article>;
      })}
    </section>
  </main>;
}
