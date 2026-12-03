import { notFound, redirect } from "next/navigation";
import { AdminPaymentReview } from "@/components/admin-payment-review";
import { AdminBookCreate } from "@/components/admin-book-create";
import { AdminBookImport } from "@/components/admin-book-import";
import { AdminBookPublish } from "@/components/admin-book-publish";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type Props = { params: Promise<{ locale: string }> };
export const dynamic = "force-dynamic";

export default async function AdminPage({ params }: Props) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const session = await createSupabaseServerClient();
  const { data: auth } = await session.auth.getUser();
  if (!auth.user) redirect(`/${rawLocale}/login`);
  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin.from("users").select("role,disabled_at").eq("id", auth.user.id).maybeSingle();
  if (!profile || profile.role !== "ADMIN" || profile.disabled_at) notFound();

  const { data: books } = await admin.from("books").select("id,slug,author_name,status,page_count,source_object_key").order("created_at", { ascending: false }).limit(100);
  const { data: payments } = await admin.from("payment_submissions").select("id,order_id,method,transaction_reference,payer_phone,submitted_at").eq("status", "SUBMITTED").order("submitted_at", { ascending: true });
  const pending = [];
  for (const payment of payments ?? []) {
    const { data: order } = await admin.from("orders").select("order_number,total_amount,user_id").eq("id", payment.order_id).maybeSingle();
    if (!order) continue;
    const { data: user } = await admin.from("users").select("email,display_name").eq("id", order.user_id).maybeSingle();
    pending.push({ ...payment, order, user });
  }
  const t = getDictionary(rawLocale);
  const title = rawLocale === "ar" ? "إدارة اقرأ" : rawLocale === "en" ? "IQRAA administration" : "Administration IQRAA";
  return (
    <>
      <SiteHeader locale={rawLocale} nav={t.nav} brandDescriptor={t.brand.descriptor} />
      <main className="container" style={{ paddingBlock: 40 }}>
        <header className="iqraa-page-heading"><span className="eyebrow">ADMIN</span><h1>{title}</h1></header>
        <AdminBookCreate locale={rawLocale} />
        <section style={{ paddingBlock: 36 }}><h2>{rawLocale === "ar" ? "إدارة الكتب" : rawLocale === "en" ? "Book management" : "Gestion des ouvrages"}</h2>
          {(books ?? []).map((book) => <article className="iqraa-admin-payment" key={book.id}><div><strong>{book.slug}</strong><p>{book.author_name} · {book.status} · {book.page_count ?? 0} pages</p></div>{book.status === "DRAFT" ? <div><AdminBookImport bookId={book.id} locale={rawLocale} /><AdminBookPublish bookId={book.id} locale={rawLocale} /></div> : null}</article>)}
        </section>
        <h2>{rawLocale === "ar" ? "المدفوعات قيد المراجعة" : rawLocale === "en" ? "Payments awaiting review" : "Paiements à vérifier"}</h2>
        {!pending.length && <div className="catalogue-empty"><p>{rawLocale === "ar" ? "لا توجد مدفوعات معلقة." : rawLocale === "en" ? "No payments are awaiting review." : "Aucun paiement en attente de vérification."}</p></div>}
        <div className="iqraa-admin-list">
          {pending.map((payment) => <article className="iqraa-admin-payment" key={payment.id}>
            <div><strong>Commande #{payment.order.order_number}</strong><p>{payment.user?.display_name ?? payment.user?.email ?? "Client"} · {payment.method}</p><p>Référence : {payment.transaction_reference} · {payment.payer_phone ?? "—"}</p><strong>{new Intl.NumberFormat("fr-FR").format(payment.order.total_amount)} FCFA</strong></div>
            <AdminPaymentReview paymentId={payment.id} locale={rawLocale} />
          </article>)}
        </div>
      </main>
      <SiteFooter footer={t.footer} />
    </>
  );
}
