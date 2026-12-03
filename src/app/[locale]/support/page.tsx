import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string }> };
const copy = {
  fr: { title: "Aide et assistance", intro: "Une question sur un achat, un paiement ou la lecture d’un ouvrage ? Notre équipe peut vous accompagner.", back: "Accueil", payment: "Paiement", paymentText: "Effectuez le paiement avec les instructions Wave ou Orange Money affichées sur votre commande. Transmettez la référence de transaction ; une preuve jointe reste facultative. L’accès est ouvert après vérification humaine.", reader: "Lecture Flipbook", readerText: "Ouvrez Ma bibliothèque, sélectionnez votre ouvrage et utilisez le sommaire, les flèches, les gestes tactiles ou les touches directionnelles. Votre progression est sauvegardée automatiquement.", contact: "Contacter l’assistance", noEmail: "L’adresse d’assistance sera affichée ici dès qu’elle aura été configurée." },
  en: { title: "Help and support", intro: "Questions about a purchase, payment or reading a book? Our team can help.", back: "Home", payment: "Payment", paymentText: "Use the Wave or Orange Money instructions shown on your order. Submit the transaction reference; attaching proof is optional. Access is granted after human verification.", reader: "Flipbook reading", readerText: "Open My library, choose a book and use the contents menu, arrows, touch gestures or arrow keys. Your progress is saved automatically.", contact: "Contact support", noEmail: "The support email will appear here once configured." },
  ar: { title: "المساعدة والدعم", intro: "هل لديك سؤال حول الشراء أو الدفع أو قراءة كتاب؟ يمكن لفريقنا مساعدتك.", back: "الرئيسية", payment: "الدفع", paymentText: "استخدم تعليمات Wave أو Orange Money الظاهرة في طلبك. أرسل مرجع المعاملة؛ وإرفاق الإثبات اختياري. يتم فتح الوصول بعد التحقق البشري.", reader: "قراءة Flipbook", readerText: "افتح مكتبتي واختر كتاباً واستخدم الفهرس أو الأسهم أو اللمس أو مفاتيح الاتجاهات. يتم حفظ تقدمك تلقائياً.", contact: "التواصل مع الدعم", noEmail: "سيظهر بريد الدعم هنا بعد ضبطه." }
} as const;

export default async function SupportPage({ params }: Props) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const t = copy[raw];
  let email = "";
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.rpc("iqraa_public_support_email");
    email = typeof data === "string" ? data : "";
  } catch {
    email = "";
  }
  return <main className="container support-page">
    <Link className="auth-link" href={`/${raw}`}>← {t.back}</Link>
    <span className="eyebrow">IQRAA</span><h1>{t.title}</h1><p>{t.intro}</p>
    <div className="support-grid">
      <article><h2>{t.payment}</h2><p>{t.paymentText}</p></article>
      <article><h2>{t.reader}</h2><p>{t.readerText}</p></article>
    </div>
    <section className="support-contact"><h2>{t.contact}</h2>
      {email ? <a className="button button-gold" href={`mailto:${email}`}>{email}</a> : <p>{t.noEmail}</p>}
    </section>
  </main>;
}
