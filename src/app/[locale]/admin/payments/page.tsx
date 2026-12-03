import { notFound, redirect } from "next/navigation";
import { reviewPaymentAction } from "../../commerce-actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

type PaymentRow = { id: string; method: string; transaction_reference: string; payer_phone: string | null; proof_object_key: string | null; submitted_at: string; orders: { order_number: number; total_amount: number; order_items: { book_title_snapshot: string }[] }[] };

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };
export default async function AdminPaymentsPage({ params }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${raw}/login`);
  const { data: admin } = await supabase.from("users").select("id, role, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!admin || admin.role !== "ADMIN" || admin.disabled_at) notFound();
  const { data: submissions } = await supabase.from("payment_submissions")
    .select("id, method, transaction_reference, payer_phone, proof_object_key, status, submitted_at, orders(order_number, total_amount, order_items(book_title_snapshot))")
    .eq("status", "SUBMITTED").order("submitted_at", { ascending: true });
  const paymentRows = await Promise.all(((submissions ?? []) as unknown as PaymentRow[]).map(async (item) => {
    if (!item.proof_object_key) return { ...item, proof_url: null as string | null };
    const { data } = await supabase.storage.from("payment-proofs").createSignedUrl(item.proof_object_key, 60);
    return { ...item, proof_url: data?.signedUrl ?? null };
  }));
  return <main className="container admin-page">
    <span className="eyebrow">IQRAA · Administration</span><h1>Vérification des paiements</h1>
    <p>Vérifiez chaque référence dans le compte marchand Wave ou Orange Money avant de valider. Une capture d’écran ne constitue pas une preuve suffisante.</p>
    {!submissions?.length ? <div className="catalogue-empty"><h2>Aucun paiement en attente</h2></div> :
      <div className="admin-list">{paymentRows.map((item) => <article className="admin-payment" key={item.id}>
        <div><strong>Commande #{item.orders?.[0]?.order_number}</strong><p>{item.orders?.[0]?.order_items?.[0]?.book_title_snapshot}</p>
          <p>{item.method === "WAVE" ? "Wave" : "Orange Money"} · {item.transaction_reference}</p>
          <p>{item.payer_phone || "Téléphone non renseigné"} · {new Date(item.submitted_at).toLocaleString("fr-CI")}</p>
          {item.proof_url && <p><a href={item.proof_url} target="_blank" rel="noreferrer">Consulter la preuve jointe</a></p>}</div>
        <form action={reviewPaymentAction} className="admin-review">
          <input type="hidden" name="locale" value={raw} /><input type="hidden" name="submissionId" value={item.id} />
          <label>Note interne <input name="note" maxLength={1000} /></label>
          <div><button className="button button-gold" name="approve" value="true">Valider et donner accès</button>
            <button className="button button-outline" name="approve" value="false">Rejeter</button></div>
        </form>
      </article>)}</div>}
  </main>;
}
