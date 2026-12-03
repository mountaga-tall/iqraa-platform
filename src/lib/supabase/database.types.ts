export type Database = {
  public: {
    Tables: {
      users: {
        Row: { id: string; email: string; password_hash: string | null; display_name: string | null; role: "CUSTOMER" | "ADMIN"; email_verified_at: string | null; disabled_at: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; email: string; password_hash?: string | null; display_name?: string | null; role?: "CUSTOMER" | "ADMIN"; email_verified_at?: string | null; disabled_at?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; email?: string; password_hash?: string | null; display_name?: string | null; role?: "CUSTOMER" | "ADMIN"; email_verified_at?: string | null; disabled_at?: string | null; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      categories: {
        Row: { id: string; slug: string; name_fr: string; name_ar: string; name_en: string; sort_order: number; created_at: string };
        Insert: { id?: string; slug: string; name_fr: string; name_ar: string; name_en: string; sort_order?: number; created_at?: string };
        Update: { id?: string; slug?: string; name_fr?: string; name_ar?: string; name_en?: string; sort_order?: number; created_at?: string };
        Relationships: [];
      };
      books: {
        Row: { id: string; slug: string; category_id: string | null; author_name: string; original_language: string; price_xof: number; page_count: number | null; status: "DRAFT" | "PUBLISHED" | "ARCHIVED"; cover_object_key: string | null; source_object_key: string | null; published_at: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; slug: string; category_id?: string | null; author_name: string; original_language: string; price_xof: number; page_count?: number | null; status?: "DRAFT" | "PUBLISHED" | "ARCHIVED"; cover_object_key?: string | null; source_object_key?: string | null; published_at?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; slug?: string; category_id?: string | null; author_name?: string; original_language?: string; price_xof?: number; page_count?: number | null; status?: "DRAFT" | "PUBLISHED" | "ARCHIVED"; cover_object_key?: string | null; source_object_key?: string | null; published_at?: string | null; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      book_translations: {
        Row: { id: string; book_id: string; locale: "fr" | "ar" | "en"; title: string; subtitle: string | null; description: string | null };
        Insert: { id?: string; book_id: string; locale: "fr" | "ar" | "en"; title: string; subtitle?: string | null; description?: string | null };
        Update: { id?: string; book_id?: string; locale?: "fr" | "ar" | "en"; title?: string; subtitle?: string | null; description?: string | null };
        Relationships: [];
      };
      orders: {
        Row: { id: string; order_number: number; user_id: string; status: "PENDING_PAYMENT" | "UNDER_REVIEW" | "PAID" | "REJECTED" | "CANCELLED" | "REFUNDED"; currency: "XOF"; total_amount: number; created_at: string; updated_at: string; paid_at: string | null };
        Insert: { id?: string; order_number?: never; user_id: string; status?: "PENDING_PAYMENT" | "UNDER_REVIEW" | "PAID" | "REJECTED" | "CANCELLED" | "REFUNDED"; currency?: "XOF"; total_amount: number; created_at?: string; updated_at?: string; paid_at?: string | null };
        Update: { id?: string; user_id?: string; status?: "PENDING_PAYMENT" | "UNDER_REVIEW" | "PAID" | "REJECTED" | "CANCELLED" | "REFUNDED"; currency?: "XOF"; total_amount?: number; created_at?: string; updated_at?: string; paid_at?: string | null };
        Relationships: [];
      };
      order_items: {
        Row: { id: string; order_id: string; book_id: string; book_title_snapshot: string; unit_price_xof: number };
        Insert: { id?: string; order_id: string; book_id: string; book_title_snapshot: string; unit_price_xof: number };
        Update: { id?: string; order_id?: string; book_id?: string; book_title_snapshot?: string; unit_price_xof?: number };
        Relationships: [];
      };
      payment_submissions: {
        Row: { id: string; order_id: string; method: "WAVE" | "ORANGE_MONEY"; payer_phone: string | null; transaction_reference: string; proof_object_key: string | null; status: "SUBMITTED" | "APPROVED" | "REJECTED"; reviewed_by: string | null; reviewed_at: string | null; review_note: string | null; submitted_at: string };
        Insert: { id?: string; order_id: string; method: "WAVE" | "ORANGE_MONEY"; payer_phone?: string | null; transaction_reference: string; proof_object_key?: string | null; status?: "SUBMITTED" | "APPROVED" | "REJECTED"; reviewed_by?: string | null; reviewed_at?: string | null; review_note?: string | null; submitted_at?: string };
        Update: { id?: string; order_id?: string; method?: "WAVE" | "ORANGE_MONEY"; payer_phone?: string | null; transaction_reference?: string; proof_object_key?: string | null; status?: "SUBMITTED" | "APPROVED" | "REJECTED"; reviewed_by?: string | null; reviewed_at?: string | null; review_note?: string | null; submitted_at?: string };
        Relationships: [];
      };
      library_entitlements: {
        Row: { id: string; user_id: string; book_id: string; order_item_id: string; granted_at: string; suspended_at: string | null; suspension_reason: string | null };
        Insert: { id?: string; user_id: string; book_id: string; order_item_id: string; granted_at?: string; suspended_at?: string | null; suspension_reason?: string | null };
        Update: { id?: string; user_id?: string; book_id?: string; order_item_id?: string; granted_at?: string; suspended_at?: string | null; suspension_reason?: string | null };
        Relationships: [];
      };
      reading_progress: {
        Row: { user_id: string; book_id: string; last_page: number; updated_at: string };
        Insert: { user_id: string; book_id: string; last_page?: number; updated_at?: string };
        Update: { user_id?: string; book_id?: string; last_page?: number; updated_at?: string };
        Relationships: [];
      };
      admin_audit_logs: {
        Row: { id: string; actor_user_id: string | null; action: string; target_type: string; target_id: string | null; details: Record<string, unknown>; created_at: string };
        Insert: { id?: string; actor_user_id?: string | null; action: string; target_type: string; target_id?: string | null; details?: Record<string, unknown>; created_at?: string };
        Update: { id?: string; actor_user_id?: string | null; action?: string; target_type?: string; target_id?: string | null; details?: Record<string, unknown>; created_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_order_for_book: { Args: { p_book_id: string }; Returns: { order_id: string; order_number: number; total_amount: number }[] };
      submit_payment_for_order: { Args: { p_order_id: string; p_method: "WAVE" | "ORANGE_MONEY"; p_transaction_reference: string; p_payer_phone?: string | null }; Returns: string };
      review_payment_submission: { Args: { p_submission_id: string; p_admin_id: string; p_approve: boolean; p_review_note?: string | null }; Returns: string };
    };
    Enums: {
      user_role: "CUSTOMER" | "ADMIN";
      book_status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
      payment_method: "WAVE" | "ORANGE_MONEY";
      order_status: "PENDING_PAYMENT" | "UNDER_REVIEW" | "PAID" | "REJECTED" | "CANCELLED" | "REFUNDED";
      payment_status: "SUBMITTED" | "APPROVED" | "REJECTED";
    };
    CompositeTypes: Record<string, never>;
  };
};
