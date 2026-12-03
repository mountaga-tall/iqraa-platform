import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

export async function GET(request: NextRequest, context: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await context.params;
  const locale = isLocale(raw) ? raw : "fr";
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next") ?? `/${locale}/library`;
  if (!code) return NextResponse.redirect(new URL(`/${locale}/login?error=callback`, request.url));
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL(`/${locale}/login?error=callback`, request.url));
  const safeNext = next.startsWith(`/${locale}/`) ? next : `/${locale}/library`;
  return NextResponse.redirect(new URL(safeNext, request.url));
}
