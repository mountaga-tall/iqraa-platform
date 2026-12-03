import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatXof } from "@/lib/money";
import { isLocale } from "@/i18n/config";

const labels = {
  fr: { title: "Mes commandes", intro: "Suivez vos achats et les vérifications de paiement.", empty: "Aucune commande pour le moment.", pending: "En attente de paiement", review: "Vérification en cours", paid: "Payée", rejected: "Paiement rejeté", cancelled: "Annulée", refunded: "Remboursée", pay: "Continuer le paiement", library: "Ma bibliothèque" },
  en: { title: "My orders", intro: "Track your purchases and payment reviews.", empty: "No orders yet.", pending: "Awaiting payment", review: "Under review", paid: "Paid", rejected: "Payment rejected", cancelled: "Cancelled", refunded: "Refunded", pay: "Continue payment", library: "My library" },
  ar: { title: "طلباتي", intro: "تابع مشترياتك والتحقق من الدفع.", empty: "لا توجد طلبات بعد.", pending: "بانتظار الدفع", review: "قيد المراجعة", paid: "مدفوع", rejected: "تم رفض الدفع", cancelled: "ملغى", refunded: "مسترد", pay: "متابعة الدفع", library: "مكتبتي" }
} as const;
const statusKey: Record<string, keyof typeof labels.fr> = {
  PENDING_PAYMENT: "pending", UNDER_REVIEW: "review", PAID: "paid", REJECTED: "rejected", CANCELLED: "cancelled", REFUNDED: "refunded"
};

type OrderRow = { id: string; order_number: number; status: string; total_amount: number; created_at: string; order_items: { book_title_snapshot: string }[] };

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };
export default async function OrdersPage({ params }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const t = labels[raw];
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${raw}/login?next=/${raw}/orders`);
  const { data: profile } = await supabase.from("users").select("id, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!profile || profile.disabled_at) redirect(`/${raw}/login`);
  const { data: orders } = await supabase.from("orders")
    .select("id, order_number, status, total_amount, created_at, order_items(book_title_snapshot), payment_submissions(status)")
    .eq("user_id", profile.id).order("created_at", { ascending: false });
  return <main className="container library-page">
    <Link className="auth-link" href={`/${raw}/library`}>← {t.library}</Link>
    <span className="eyebrow">IQRAA</span><h1>{t.title}</h1><p>{t.intro}</p>
    {!orders?.length ? <div className="catalogue-empty"><h2>{t.empty}</h2></div> :
      <div className="order-list">{(orders as OrderRow[]).map((order) => <article className="order-card" key={order.id}>
        <div><strong>#{order.order_number} · {order.order_items?.[0]?.book_title_snapshot}</strong>
          <p>{new Date(order.created_at).toLocaleDateString(raw === "ar" ? "ar-CI" : raw === "en" ? "en-CI" : "fr-CI")}</p></div>
        <strong>{formatXof(Number(order.total_amount), raw)}</strong>
        <span className={`order-status status-${String(order.status).toLowerCase()}`}>{t[statusKey[order.status] ?? "pending"]}</span>
        {["PENDING_PAYMENT","REJECTED"].includes(order.status) && <Link className="button button-small button-outline" href={`/${raw}/checkout/${order.id}`}>{t.pay}</Link>}
      </article>)}</div>}
  </main>;
}
