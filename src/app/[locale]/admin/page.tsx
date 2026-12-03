import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";
import { formatXof } from "@/lib/money";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };
export default async function AdminDashboard({ params }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${raw}/login`);
  const { data: admin } = await supabase.from("users").select("role, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!admin || admin.role !== "ADMIN" || admin.disabled_at) notFound();
  const { data, error } = await supabase.rpc("iqraa_admin_stats");
  const stats = data?.[0];
  return <main className="container admin-page">
    <span className="eyebrow">IQRAA · Administration</span><h1>Tableau de bord</h1>
    {error || !stats ? <p className="form-error">Les statistiques ne sont pas disponibles. Vérifiez la migration 0006.</p> :
      <div className="admin-stats">
        <article><small>Clients actifs</small><strong>{stats.customer_count}</strong></article>
        <article><small>Ouvrages publiés</small><strong>{stats.published_book_count}</strong></article>
        <article><small>Commandes</small><strong>{stats.order_count}</strong></article>
        <article><small>Paiements à vérifier</small><strong>{stats.pending_payment_count}</strong></article>
        <article><small>Chiffre d’affaires validé</small><strong>{formatXof(Number(stats.approved_revenue_xof), raw)}</strong></article>
        <article><small>Lecteurs actifs</small><strong>{stats.active_reader_count}</strong></article>
        <article><small>Pages de lecture enregistrées</small><strong>{stats.saved_reading_pages}</strong></article>
      </div>}
    <div className="admin-links">
      <Link className="admin-link-card" href={`/${raw}/admin/customers`}><strong>Gestion des clients</strong><span>Consulter, suspendre et rétablir les comptes →</span></Link>
      <Link className="admin-link-card" href={`/${raw}/admin/catalogue`}><strong>Catalogue et Flipbooks</strong><span>Créer, importer, convertir et publier les ouvrages →</span></Link>
      <Link className="admin-link-card" href={`/${raw}/admin/payments`}><strong>Vérification des paiements</strong><span>Valider ou rejeter les transactions manuellement →</span></Link>
      <Link className="admin-link-card" href={`/${raw}/admin/access`}><strong>Droits de bibliothèque</strong><span>Suspendre ou rétablir un accès avec journalisation →</span></Link>
      <Link className="admin-link-card" href={`/${raw}/admin/settings`}><strong>Paramètres de paiement</strong><span>Configurer les instructions Wave et Orange Money →</span></Link>
    </div>
  </main>;
}
