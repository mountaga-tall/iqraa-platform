import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";
import { markNotificationReadAction } from "./notification-actions";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };
const labels = {
  fr: { title: "Notifications", empty: "Aucune notification.", back: "Ma bibliothèque", approved: "Votre paiement a été validé. Le livre est maintenant disponible dans votre bibliothèque.", rejected: "Votre paiement n’a pas été validé. Consultez votre commande pour transmettre une nouvelle référence.", mark: "Marquer comme lu", unread: "Non lu" },
  en: { title: "Notifications", empty: "No notifications yet.", back: "My library", approved: "Your payment has been approved. The book is now in your library.", rejected: "Your payment was not approved. Open your order to submit a new reference.", mark: "Mark as read", unread: "Unread" },
  ar: { title: "الإشعارات", empty: "لا توجد إشعارات حالياً.", back: "مكتبتي", approved: "تم تأكيد الدفع وأصبح الكتاب متاحاً في مكتبتك.", rejected: "لم تتم الموافقة على الدفع. افتح طلبك لإرسال مرجع جديد.", mark: "تحديد كمقروء", unread: "غير مقروء" }
} as const;
type NotificationRow = { id: string; type: string; reference_id: string | null; read_at: string | null; created_at: string };

export default async function NotificationsPage({ params }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const t = labels[raw];
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${raw}/login`);
  const { data: profile } = await supabase.from("users").select("id, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!profile || profile.disabled_at) redirect(`/${raw}/login`);
  const { data } = await supabase.from("notifications").select("id, type, reference_id, read_at, created_at")
    .eq("user_id", profile.id).order("created_at", { ascending: false }).limit(50);
  const rows = (data ?? []) as NotificationRow[];
  return <main className="container library-page">
    <Link className="auth-link" href={`/${raw}/library`}>← {t.back}</Link>
    <span className="eyebrow">IQRAA</span><h1>{t.title}</h1>
    {!rows.length ? <div className="catalogue-empty"><p>{t.empty}</p></div> :
      <div className="notification-list">{rows.map((item) => <article className={`notification-card${item.read_at ? " is-read" : ""}`} key={item.id}>
        <div><strong>{item.type === "PAYMENT_APPROVED" ? "✓ IQRAA" : "IQRAA"}</strong>
          <p>{item.type === "PAYMENT_APPROVED" ? t.approved : t.rejected}</p>
          <small>{new Date(item.created_at).toLocaleString(raw === "ar" ? "ar-CI" : raw === "en" ? "en-CI" : "fr-CI")}</small>
          {item.reference_id && <p><Link href={`/${raw}/orders`}>Voir mes commandes →</Link></p>}
        </div>
        {!item.read_at && <form action={markNotificationReadAction}><input type="hidden" name="locale" value={raw} /><input type="hidden" name="notificationId" value={item.id} /><button className="button button-small button-outline" type="submit">{t.mark}</button></form>}
        {item.read_at && <small>{t.unread === "Unread" ? "Read" : raw === "ar" ? "مقروء" : "Lu"}</small>}
      </article>)}</div>}
  </main>;
}
