import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { getDirection, isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

type LocaleLayoutProps = Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>;

const openGraphLocales = { fr: "fr_CI", ar: "ar_SA", en: "en_US" } as const;

export async function generateMetadata({
  params,
}: Pick<LocaleLayoutProps, "params">): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) return {};

  const dictionary = getDictionary(rawLocale);
  return {
    title: { absolute: dictionary.metadata.title },
    description: dictionary.metadata.description,
    alternates: {
      canonical: `/${rawLocale}`,
      languages: { fr: "/fr", ar: "/ar", en: "/en" }
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: dictionary.metadata.title,
      description: dictionary.metadata.description,
      siteName: "IQRAA",
      type: "website",
      locale: openGraphLocales[rawLocale],
      alternateLocale: locales
        .filter((candidate) => candidate !== rawLocale)
        .map((candidate) => openGraphLocales[candidate])
    },
    twitter: {
      card: "summary_large_image",
      title: dictionary.metadata.title,
      description: dictionary.metadata.description
    }
  };
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} dir={getDirection(locale)}>
      <body>{children}</body>
    </html>
  );
}
