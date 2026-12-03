import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";
import { savePaymentSettingsAction } from "../settings-actions";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ result?: string; error?: string }> };
export default async function AdminSettingsPage({ params, searchParams }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const q = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${raw}/login`);
  const { data: admin } = await supabase.from("users").select("role, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!admin || admin.role !== "ADMIN" || admin.disabled_at) notFound();
  const { data: settings } = await supabase.from("payment_settings").select("*").eq("id", true).maybeSingle();
  return <main className="container admin-page">
    <span className="eyebrow">IQRAA · Administration</span><h1>Paramètres de paiement</h1>
    <p>Renseignez les instructions de paiement que les clients verront après avoir créé leur commande. N’inscrivez jamais de PIN, OTP ou code secret.</p>
    {q.result === "saved" && <p className="form-success" role="status">Paramètres enregistrés.</p>}
    {q.error && <p className="form-error" role="alert">Vérifiez les informations saisies.</p>}
    <section className="admin-create-card">
      <form action={savePaymentSettingsAction} className="auth-form">
        <input type="hidden" name="locale" value={raw} />
        <label>Instructions Wave<textarea name="wave" rows={5} maxLength={2000} defaultValue={settings?.wave_instructions ?? ""} placeholder="Nom marchand, numéro ou étapes de paiement…" /></label>
        <label>Instructions Orange Money<textarea name="orange" rows={5} maxLength={2000} defaultValue={settings?.orange_money_instructions ?? ""} placeholder="Nom marchand, numéro ou étapes de paiement…" /></label>
        <label>E-mail support<input name="supportEmail" type="email" maxLength={320} defaultValue={settings?.support_email ?? ""} /></label>
        <button className="button button-gold" type="submit">Enregistrer les paramètres</button>
      </form>
    </section>
  </main>;
}
