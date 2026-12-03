import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LogoutButton } from "@/components/logout-button";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type Props = { params: Promise<{ locale: string }> };
export const dynamic = "force-dynamic";

export default async function AccountPage({ params }: Props) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/${rawLocale}/login`);

  const admin = createSupabaseAdminClient();
  const { data: entitlements } = await admin.from("library_entitlements").select("book_id,granted_at,suspended_at").eq("user_id", auth.user.id).order("granted_at", { ascending: false });
  const { data: orders } = await admin.from("orders").select("id,order_number,status,total_amount,created_at").eq("user_id", auth.user.id).order("created_at", { ascending: false }).limit(30);
  const library = [];
  for (const item of entitlements ?? []) {
    const [{ data: book }, { data: translation }] = await Promise.all([
      admin.from("books").select("id,slug,page_count").eq("id", item.book_id).maybeSingle(),
      admin.from("book_translations").select("title").eq("book_id", item.book_id).eq("locale", rawLocale).maybeSingle()
    ]);
    if (book) library.push({ ...book, title: translation?.title ?? book.slug, suspended: Boolean(item.suspended_at) });
  }
  const t = getDictionary(rawLocale);
  const title = rawLocale === "ar" ? "مكتبتي" : rawLocale === "en" ? "My library" : "Ma bibliothèque";
  return (
    <>
      <SiteHeader locale={rawLocale} nav={t.nav} brandDescriptor={t.brand.descriptor} />
      <main className="container">
        <header className="iqraa-page-heading"><span className="eyebrow">{t.account.eyebrow}</span><h1>{title}</h1><p>{auth.user.email}</p><LogoutButton locale={rawLocale} /></header>
        <section className="iqraa-book-grid">
          {library.map((book) => <article className="iqraa-book-card" key={book.id}>
            <div className="iqraa-book-card-content"><h2>{book.title}</h2><p>{book.suspended ? (rawLocale === "ar" ? "تم تعليق الوصول" : rawLocale === "en" ? "Access suspended" : "Accès suspendu") : (rawLocale === "ar" ? "وصول دائم" : rawLocale === "en" ? "Permanent access" : "Accès permanent")}</p>
            {!book.suspended && <Link className="button button-gold" href={`/${rawLocale}/read/${book.id}`}>{rawLocale === "ar" ? "اقرأ الآن" : rawLocale === "en" ? "Read now" : "Lire maintenant"}</Link>}</div>
          </article>)}
          {!library.length && <div className="catalogue-empty"><h3>{rawLocale === "ar" ? "مكتبتك فارغة" : rawLocale === "en" ? "Your library is empty" : "Votre bibliothèque est vide"}</h3><p>{rawLocale === "ar" ? "ستظهر هنا الكتب التي اشتريتها." : rawLocale === "en" ? "Your purchased books will appear here." : "Les ouvrages achetés apparaîtront ici."}</p><Link className="button button-gold" href={`/${rawLocale}/catalogue`}>{t.nav.catalogue}</Link></div>}
        </section>
        <section style={{ paddingBlock: 54 }}>
          <h2>{rawLocale === "ar" ? "طلباتي" : rawLocale === "en" ? "My orders" : "Mes commandes"}</h2>
          <table className="iqraa-table"><thead><tr><th>#</th><th>{rawLocale === "ar" ? "الحالة" : rawLocale === "en" ? "Status" : "Statut"}</th><th>{rawLocale === "ar" ? "المبلغ" : rawLocale === "en" ? "Amount" : "Montant"}</th></tr></thead>
          <tbody>{(orders ?? []).map((order) => <tr key={order.id}><td>{order.order_number}</td><td>{order.status}</td><td>{new Intl.NumberFormat("fr-FR").format(order.total_amount)} FCFA</td></tr>)}</tbody></table>
        </section>
      </main>
      <SiteFooter footer={t.footer} />
    </>
  );
}
