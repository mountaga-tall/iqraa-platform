"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";

async function requireAdmin(locale: "fr" | "ar" | "en") {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);
  const { data: profile } = await supabase.from("users").select("id, role, disabled_at").eq("auth_user_id", user.id).maybeSingle();
  if (!profile || profile.role !== "ADMIN" || profile.disabled_at) redirect(`/${locale}`);
  return supabase;
}

function readTranslations(formData: FormData) {
  return (["fr", "ar", "en"] as const).map((lang) => ({
    locale: lang,
    title: String(formData.get(`title_${lang}`) ?? "").trim(),
    description: String(formData.get(`description_${lang}`) ?? "").trim()
  }));
}

export async function createBookAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const author = String(formData.get("author") ?? "").trim();
  const price = Number(formData.get("price"));
  const originalLanguage = String(formData.get("originalLanguage") ?? "fr");
  const categoryId = String(formData.get("categoryId") ?? "").trim() || null;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !author || !Number.isSafeInteger(price) || price < 0 || !["fr","ar","en","und"].includes(originalLanguage) || (categoryId && !/^[0-9a-f-]{36}$/i.test(categoryId))) {
    redirect(`/${locale}/admin/catalogue?error=invalid`);
  }
  const translations = readTranslations(formData);
  if (translations.some((item) => !item.title)) redirect(`/${locale}/admin/catalogue?error=translations`);

  const supabase = await requireAdmin(locale);
  const { data: book, error } = await supabase.from("books").insert({
    slug, author_name: author, price_xof: price, original_language: originalLanguage,
    category_id: categoryId, status: "DRAFT"
  }).select("id").single();
  if (error || !book) redirect(`/${locale}/admin/catalogue?error=create`);
  const { error: translationError } = await supabase.from("book_translations").insert(
    translations.map((item) => ({ ...item, book_id: book.id }))
  );
  if (translationError) {
    await supabase.from("books").delete().eq("id", book.id);
    redirect(`/${locale}/admin/catalogue?error=translations`);
  }
  redirect(`/${locale}/admin/catalogue?created=1`);
}

export async function updateBookAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const bookId = String(formData.get("bookId") ?? "");
  const author = String(formData.get("author") ?? "").trim();
  const price = Number(formData.get("price"));
  const categoryId = String(formData.get("categoryId") ?? "").trim() || null;
  if (!/^[0-9a-f-]{36}$/i.test(bookId) || !author || !Number.isSafeInteger(price) || price < 0 || (categoryId && !/^[0-9a-f-]{36}$/i.test(categoryId))) redirect(`/${locale}/admin/catalogue?error=invalid`);
  const translations = readTranslations(formData);
  if (translations.some((item) => !item.title)) redirect(`/${locale}/admin/catalogue?error=translations`);
  const supabase = await requireAdmin(locale);
  const { error: bookError } = await supabase.from("books")
    .update({ author_name: author, price_xof: price, category_id: categoryId })
    .eq("id", bookId);
  if (bookError) redirect(`/${locale}/admin/catalogue?error=update`);
  const { error: translationError } = await supabase.from("book_translations").upsert(
    translations.map((item) => ({ ...item, book_id: bookId })),
    { onConflict: "book_id,locale" }
  );
  redirect(`/${locale}/admin/catalogue?result=${translationError ? "error" : "updated"}`);
}

export async function publishBookAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const bookId = String(formData.get("bookId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) redirect(`/${locale}/admin/catalogue`);
  const supabase = await requireAdmin(locale);
  const { data: book } = await supabase.from("books").select("id, page_count, source_object_key, cover_object_key").eq("id", bookId).maybeSingle();
  const { count: pageCount } = await supabase.from("book_pages").select("id", { count: "exact", head: true }).eq("book_id", bookId);
  const { count: translationCount } = await supabase.from("book_translations").select("id", { count: "exact", head: true }).eq("book_id", bookId);
  if (!book || !book.page_count || !book.source_object_key || !book.cover_object_key || pageCount !== book.page_count || translationCount !== 3) redirect(`/${locale}/admin/catalogue?error=notready`);
  const { error } = await supabase.from("books").update({ status: "PUBLISHED", published_at: new Date().toISOString() }).eq("id", bookId);
  redirect(`/${locale}/admin/catalogue?result=${error ? "error" : "published"}`);
}

export async function archiveBookAction(formData: FormData) {
  const raw = String(formData.get("locale") ?? "fr");
  const locale = isLocale(raw) ? raw : "fr";
  const bookId = String(formData.get("bookId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(bookId)) redirect(`/${locale}/admin/catalogue`);
  const supabase = await requireAdmin(locale);
  const { error } = await supabase.from("books").update({ status: "ARCHIVED" }).eq("id", bookId);
  redirect(`/${locale}/admin/catalogue?result=${error ? "error" : "archived"}`);
}
