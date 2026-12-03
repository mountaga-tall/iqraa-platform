import { notFound, redirect } from "next/navigation";
import { PaymentSubmissionForm } from "@/components/payment-submission-form";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type Props = { params: Promise<{ locale: string; orderId: string }> };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ params }: Props) {
  const { locale: rawLocale, orderId } = await params;
  if (!isLocale(rawLocale)) notFound();
  const session = await createSupabaseServerClient();
  const { data: auth } = await session.auth.getUser();
  if (!auth.user) redirect(`/${rawLocale}/login`);
  const admin = createSupabaseAdminClient();
  const { data: order } = await admin.from("orders").select("id,order_number,status,total_amount,user_id").eq("id", orderId).eq("user_id", auth.user.id).maybeSingle();
  if (!order) notFound();
  const { data: items } = await admin.from("order_items").select("book_title_snapshot").eq("order_id", order.id);
  const t = getDictionary(rawLocale);
  const isReview = order.status === "UNDER_REVIEW" || order.status === "PAID";
  const message = rawLocale === "ar" ? (order.status === "PAID" ? "تم تأكيد الدفع. الكتاب متاح في مكتبتك." : "تم استلام بيانات الدفع وهي قيد المراجعة.") : rawLocale === "en" ? (order.status === "PAID" ? "Payment confirmed. Your book is in your library." : "Your payment details have been received and are under review.") : (order.status === "PAID" ? "Paiement confirmé. Votre livre est disponible dans votre bibliothèque." : "Vos informations de paiement ont été reçues et sont en cours de vérification.");
  return (
    <>
      <SiteHeader locale={rawLocale} nav={t.nav} brandDescriptor={t.brand.descriptor} />
      <main className="container" style={{ maxWidth: 760, paddingBlock: 50 }}>
        <header className="iqraa-page-heading"><span className="eyebrow">IQRAA</span><h1>{rawLocale === "ar" ? "الدفع" : rawLocale === "en" ? "Checkout" : "Finaliser la commande"}</h1><p>Commande #{order.order_number} · {(items ?? []).map((item) => item.book_title_snapshot).join(", ")}</p><strong className="iqraa-price">{new Intl.NumberFormat("fr-FR").format(order.total_amount)} FCFA</strong></header>
        {isReview ? <div className="iqraa-payment-info" role="status">{message}<p><a href={`/${rawLocale}/account`}>{rawLocale === "ar" ? "العودة إلى مكتبتي" : rawLocale === "en" ? "Go to my library" : "Accéder à ma bibliothèque"}</a></p></div> : <PaymentSubmissionForm orderId={order.id} locale={rawLocale} waveLabel={process.env.WAVE_MERCHANT_LABEL ?? "Wave — coordonnées communiquées par IQRAA"} orangeLabel={process.env.ORANGE_MONEY_MERCHANT_LABEL ?? "Orange Money — coordonnées communiquées par IQRAA"} />}
      </main>
      <SiteFooter footer={t.footer} />
    </>
  );
}
