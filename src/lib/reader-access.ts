import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type ReaderAccess = {
  userId: string;
  book: { id: string; page_count: number | null };
};

export async function requireReaderAccess(bookId: string): Promise<ReaderAccess | null> {
  const sessionClient = await createSupabaseServerClient();
  const { data: authData, error: authError } = await sessionClient.auth.getUser();
  if (authError || !authData.user) return null;

  const admin = createSupabaseAdminClient();
  const [{ data: profile }, { data: entitlement }, { data: book }] = await Promise.all([
    admin.from("users").select("id,disabled_at").eq("id", authData.user.id).maybeSingle(),
    admin.from("library_entitlements").select("id,suspended_at").eq("user_id", authData.user.id).eq("book_id", bookId).maybeSingle(),
    admin.from("books").select("id,page_count").eq("id", bookId).maybeSingle()
  ]);

  if (!profile || profile.disabled_at || !entitlement || entitlement.suspended_at || !book) return null;
  return { userId: authData.user.id, book };
}
