import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { submitPaymentAction } from "../../commerce-actions";
import { PaymentSubmissionForm } from "@/components/checkout/payment-submission-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatXof } from "@/lib/money";
import { isLocale } from "@/i18n/config";

const labels = {
  fr: { title: "Finaliser votre achat", intro: "Effectuez le paiement sur le compte marchand indiqué, puis transmettez la référence de transaction.", wave: "Instructions Wave", orange: "Instructions Orange Money", method: "Mode de paiement", reference: "Référence de transaction", phone: "Téléphone utilisé (facultatif)", submit: "Envoyer pour vérification", submitted: "Référence reçue. Votre accès sera activé après vérification manuelle.", back: "Ma bibliothèque", waiting: "En attente de vérification", paid: "Paiement confirmé. Votre ouvrage est disponible dans votre bibliothèque.", unavailable: "Cette commande ne peut plus recevoir de paiement.", error: "La référence n’a pas pu être enregistrée. Vérifiez les informations et réessayez.", help: "Ne communiquez jamais votre code PIN ou OTP. Preuve facultative : image ou PDF de 5 Mo maximum.", proof: "Preuve de paiement (facultatif)" },
  en: { title: "Complete your purchase", intro: "Pay using the merchant instructions, then submit your transaction reference.", wave: "Wave instructions", orange: "Orange Money instructions", method: "Payment method", reference: "Transaction reference", phone: "Phone used (optional)", submit: "Submit for review", submitted: "Reference received. Access is granted after manual verification.", back: "My library", waiting: "Awaiting review", paid: "Payment confirmed. Your book is available in your library.", unavailable: "This order can no longer accept payment.", error: "The reference could not be submitted. Check the details and try again.", help: "Never share your PIN or OTP. Optional proof: image or PDF up to 5 MB.", proof: "Payment proof (optional)" },
  ar: { title: "إتمام الشراء", intro: "أرسل المبلغ إلى حساب التاجر ثم أدخل مرجع المعاملة.", wave: "تعليمات Wave", orange: "تعليمات Orange Money", method: "طريقة الدفع", reference: "مرجع المعاملة", phone: "رقم الهاتف (اختياري)", submit: "إرسال للتحقق", submitted: "تم استلام المرجع. سيتم تفعيل الوصول بعد التحقق اليدوي.", back: "مكتبتي", waiting: "بانتظار المراجعة", paid: "تم تأكيد الدفع. الكتاب متاح في مكتبتك.", unavailable: "لا يمكن دفع هذه الطلبية بعد الآن.", error: "تعذر إرسال المرجع. تحقق من البيانات وحاول مجدداً.", help: "لا تشارك أبداً رمز PIN أو OTP. إثبات اختياري: صورة أو PDF بحد أقصى 5 ميغابايت.", proof: "إثبات الدفع (اختياري)" }
} as const;

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; orderId: string }>; searchParams: Promise<{ submitted?: string; error?: string }> };
export default async function CheckoutPage({ params, searchParams }: Props) {
  const { locale: raw, orderId } = await params;
  if (!isLocale(raw) || !/^[0-9a-f-]{36}$/i.test(orderId)) notFound();
  const q = await searchParams;
  const t = labels[raw];
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${raw}/login`);
  const { data: profile } = await supabase.from("users").select("id, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!profile || profile.disabled_at) redirect(`/${raw}/login`);
  const { data: order } = await supabase.from("orders")
    .select("id, order_number, status, total_amount, order_items(book_title_snapshot)")
    .eq("id", orderId).eq("user_id", profile.id).maybeSingle();
  if (!order) notFound();
  const { data: settings } = await supabase.from("payment_settings")
    .select("wave_instructions, orange_money_instructions").eq("id", true).maybeSingle();
  const isSubmitted = order.status === "UNDER_REVIEW" || q.submitted === "1";
  const isPaid = order.status === "PAID";
  const isClosed = ["CANCELLED", "REFUNDED"].includes(order.status);
  return <main className="container checkout-page">
    <Link className="auth-link" href={`/${raw}/library`}>← {t.back}</Link>
    <span className="eyebrow">IQRAA · XOF</span><h1>{t.title}</h1><p>{t.intro}</p>
    <section className="checkout-card">
      <p><strong>Commande #{order.order_number}</strong></p>
      <p>{(order.order_items as { book_title_snapshot: string }[] | null)?.[0]?.book_title_snapshot}</p>
      <h2>{formatXof(Number(order.total_amount), raw)}</h2>
      {q.error && <p className="form-error" role="alert">{t.error}</p>}
      {isPaid ? <p className="form-success" role="status">{t.paid} <Link href={`/${raw}/library`}>{t.back}</Link></p> : isClosed ? <p className="form-error" role="status">{t.unavailable}</p> : isSubmitted ? <p className="form-success" role="status">{t.submitted} {t.waiting}</p> : <>
        <div className="payment-instructions">
          <article><h3>{t.wave}</h3><p>{settings?.wave_instructions || "Les instructions Wave seront configurées par l'administration."}</p></article>
          <article><h3>{t.orange}</h3><p>{settings?.orange_money_instructions || "Les instructions Orange Money seront configurées par l'administration."}</p></article>
        </div>
        <PaymentSubmissionForm
          locale={raw}
          orderId={orderId}
          action={submitPaymentAction}
          labels={{ method: t.method, reference: t.reference, phone: t.phone, proof: t.proof, submit: t.submit, help: t.help }}
        />
      </>}
    </section>
  </main>;
}
