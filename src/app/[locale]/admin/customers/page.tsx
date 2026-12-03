import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";
import { setCustomerStatusAction } from "../customer-actions";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ result?: string }> };
type CustomerRow = { customer_id: string; email: string; display_name: string; created_at: string; disabled_at: string | null; disabled_reason: string | null; owned_books: number };

export default async function AdminCustomersPage({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const q = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${raw}/login`);
  const { data: admin } = await supabase.from("users").select("id, role, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!admin || admin.role !== "ADMIN" || admin.disabled_at) notFound();
  const { data, error } = await supabase.rpc("iqraa_admin_list_customers");
  const customers = (data ?? []) as CustomerRow[];
  return <main className="container admin-page">
    <span className="eyebrow">IQRAA · Administration</span><h1>Gestion des clients</h1>
    <p>Suspendez ou rétablissez un compte client. Une suspension bloque la connexion et la lecture, sans supprimer l’historique des commandes.</p>
    {q.result === "saved" && <p className="form-success" role="status">Compte mis à jour.</p>}
    {q.result === "error" && <p className="form-error" role="alert">Impossible de modifier ce compte.</p>}
    {error ? <p className="form-error">Appliquez la migration 0015 pour activer cette page.</p> :
      <div className="admin-list">{customers.map((customer) => <article className="admin-payment" key={customer.customer_id}>
        <div><strong>{customer.display_name || customer.email}</strong><p>{customer.email}</p>
          <p>Inscription : {new Date(customer.created_at).toLocaleDateString("fr-CI")} · {customer.owned_books} livre(s) actif(s)</p>
          {customer.disabled_at && <p className="form-error">Compte suspendu : {customer.disabled_reason}</p>}</div>
        <form action={setCustomerStatusAction} className="admin-review">
          <input type="hidden" name="locale" value={raw} /><input type="hidden" name="customerId" value={customer.customer_id} />
          <label>Motif (si suspension)<input name="reason" maxLength={500} defaultValue={customer.disabled_reason ?? ""} /></label>
          <button className="button button-small button-outline" type="submit" name="disable" value={customer.disabled_at ? "false" : "true"}>{customer.disabled_at ? "Rétablir le compte" : "Suspendre le compte"}</button>
        </form>
      </article>)}</div>}
  </main>;
}
