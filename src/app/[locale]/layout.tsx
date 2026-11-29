import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { getDirection, isLocale, locales } from "@/i18n/config";

export const metadata: Metadata = {
  title: {
    default: "IQRAA — La connaissance à portée de page.",
    template: "%s | IQRAA",
  },
  description:
    "IQRAA, bibliothèque numérique islamique. Découvrez des ouvrages à lire en ligne.",
  applicationName: "IQRAA",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

type LocaleLayoutProps = Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>;

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return (
    <html lang={locale} dir={getDirection(locale)}>
      <body>{children}</body>
    </html>
  );
}
