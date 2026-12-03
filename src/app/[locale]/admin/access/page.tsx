import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";
import { setEntitlementStatusAction } from "../access-actions";

type EntitlementRow = { entitlement_id: string; customer_email: string; customer_name: string | null; book_title: string; granted_at: string; suspended_at: string | null; suspension_reason: string | null };

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ result?: string }> };
export default async function AdminAccessPage({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const q = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${raw}/login`);
  const { data: admin } = await supabase.from("users").select("role, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!admin || admin.role !== "ADMIN" || admin.disabled_at) notFound();
  const { data: entitlements, error } = await supabase.rpc("iqraa_admin_list_entitlements");
  return <main className="container admin-page">
    <span className="eyebrow">IQRAA · Administration</span><h1>Droits de bibliothèque</h1>
    <p>Un achat validé donne un accès permanent. Une suspension est réversible et chaque action est journalisée.</p>
    {q.result === "saved" && <p className="form-success" role="status">Modification enregistrée.</p>}
    {q.result === "error" && <p className="form-error" role="alert">La modification n’a pas abouti.</p>}
    {error ? <p className="form-error">Appliquez la migration 0008 pour afficher les droits.</p> :
      <div className="admin-list">{((entitlements ?? []) as EntitlementRow[]).map((item) => <article className="admin-payment" key={item.entitlement_id}>
        <div><strong>{item.book_title}</strong><p>{item.customer_name || item.customer_email} · {item.customer_email}</p>
          <p>Accès accordé le {new Date(item.granted_at).toLocaleDateString("fr-CI")}</p>
          {item.suspended_at && <p className="form-error">Suspendu : {item.suspension_reason}</p>}</div>
        <form action={setEntitlementStatusAction} className="admin-review">
          <input type="hidden" name="locale" value={raw} /><input type="hidden" name="entitlementId" value={item.entitlement_id} />
          <label>Motif (si suspension)<input name="reason" maxLength={500} defaultValue={item.suspension_reason ?? ""} /></label>
          <button className="button button-small button-outline" type="submit" name="suspend" value={item.suspended_at ? "false" : "true"}>
            {item.suspended_at ? "Réactiver l'accès" : "Suspendre l'accès"}
          </button>
        </form>
      </article>)}</div>}
  </main>;
}
