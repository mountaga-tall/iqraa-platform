import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signOutAction } from "../auth-actions";
import { isLocale } from "@/i18n/config";

const labels = {
  fr: { title: "Ma bibliothèque", intro: "Retrouvez ici les ouvrages dont le paiement a été validé.", empty: "Votre bibliothèque est encore vide.", open: "Lire en ligne", back: "Accueil", orders: "Mes commandes", profile: "Mon profil", notifications: "Notifications", support: "Aide", signout: "Déconnexion", suspended: "Accès suspendu" },
  en: { title: "My library", intro: "Find the books whose payment has been approved.", empty: "Your library is empty for now.", open: "Read online", back: "Home", orders: "My orders", profile: "My profile", notifications: "Notifications", support: "Support", signout: "Sign out", suspended: "Access suspended" },
  ar: { title: "مكتبتي", intro: "ستجد هنا الكتب التي تم تأكيد دفعها.", empty: "مكتبتك فارغة حالياً.", open: "اقرأ عبر الإنترنت", back: "الرئيسية", orders: "طلباتي", profile: "ملفي الشخصي", notifications: "الإشعارات", support: "المساعدة", signout: "تسجيل الخروج", suspended: "تم تعليق الوصول" }
} as const;

type LibraryEntitlement = {
  book_id: string;
  suspended_at: string | null;
  granted_at: string;
  books: {
    book_translations: { locale: string; title: string; description: string | null }[];
    book_pages: { count: number }[];
  } | null;
};
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

export default async function LibraryPage({ params }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const t = labels[raw];
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${raw}/login?next=/${raw}/library`);
  const { data: profile } = await supabase.from("users").select("id, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!profile || profile.disabled_at) redirect(`/${raw}/login`);
  const { data: entitlements } = await supabase.from("library_entitlements")
    .select("book_id, suspended_at, granted_at, books(id, book_translations(title, description, locale), book_pages(count))")
    .eq("user_id", profile.id).order("granted_at", { ascending: false });
  const books = ((entitlements ?? []) as unknown as LibraryEntitlement[]).map((entry) => {
    const translations = entry.books?.book_translations ?? [];
    const translation = translations.find((item) => item.locale === raw) ?? translations[0];
    return {
      id: entry.book_id,
      suspended: Boolean(entry.suspended_at),
      title: translation?.title ?? "IQRAA",
      description: translation?.description ?? "",
      pages: entry.books?.book_pages?.[0]?.count ?? 0
    };
  });

  return <main className="container library-page">
    <Link className="text-link" style={{ color: "var(--iqra-green)" }} href={`/${raw}`}>← {t.back}</Link>
    <span className="eyebrow">IQRAA</span><h1>{t.title}</h1><p>{t.intro}</p>
    <div className="library-actions">
      <Link className="button button-small button-outline" href={`/${raw}/orders`}>{t.orders}</Link>
      <Link className="button button-small button-outline" href={`/${raw}/profile`}>{t.profile}</Link>
      <Link className="button button-small button-outline" href={`/${raw}/notifications`}>{t.notifications}</Link>
      <Link className="button button-small button-outline" href={`/${raw}/support`}>{t.support}</Link>
      <form action={signOutAction}><input type="hidden" name="locale" value={raw} /><button className="button button-small button-outline" type="submit">{t.signout}</button></form>
    </div>
    {books.length === 0 ? <div className="catalogue-empty"><h2>{t.empty}</h2></div> :
      <div className="library-grid">{books.map((book) => <article className="library-book" key={book.id}>
        <span className="library-book-mark" aria-hidden="true">۞</span><h2>{book.title}</h2>
        <p>{book.description}</p><small>{book.pages} pages</small>
        {book.suspended ? <span className="account-status">{t.suspended}</span> :
          <Link className="button button-gold" href={`/${raw}/library/${book.id}`}>{t.open} →</Link>}
      </article>)}</div>}
  </main>;
}
