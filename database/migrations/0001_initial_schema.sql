-- IQRAA initial PostgreSQL schema
-- Apply with: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/migrations/0001_initial_schema.sql
-- This migration intentionally contains no real customer data or credentials.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE user_role AS ENUM ('CUSTOMER', 'ADMIN');
CREATE TYPE book_status AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE payment_method AS ENUM ('WAVE', 'ORANGE_MONEY');
CREATE TYPE order_status AS ENUM ('PENDING_PAYMENT', 'UNDER_REVIEW', 'PAID', 'REJECTED', 'CANCELLED', 'REFUNDED');
CREATE TYPE payment_status AS ENUM ('SUBMITTED', 'APPROVED', 'REJECTED');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(320) NOT NULL,
  password_hash TEXT NOT NULL,
  display_name VARCHAR(160),
  role user_role NOT NULL DEFAULT 'CUSTOMER',
  email_verified_at TIMESTAMPTZ,
  disabled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_lower_uq ON users (lower(email));

CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(100) NOT NULL UNIQUE,
  name_fr VARCHAR(160) NOT NULL,
  name_ar VARCHAR(160) NOT NULL,
  name_en VARCHAR(160) NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(180) NOT NULL UNIQUE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  author_name VARCHAR(240) NOT NULL,
  original_language VARCHAR(10) NOT NULL,
  price_xof BIGINT NOT NULL CHECK (price_xof >= 0),
  page_count INTEGER CHECK (page_count IS NULL OR page_count > 0),
  status book_status NOT NULL DEFAULT 'DRAFT',
  cover_object_key TEXT,
  source_object_key TEXT,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (original_language IN ('fr', 'ar', 'en', 'und'))
);

CREATE TABLE book_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  locale VARCHAR(2) NOT NULL CHECK (locale IN ('fr', 'ar', 'en')),
  title VARCHAR(300) NOT NULL,
  subtitle VARCHAR(400),
  description TEXT,
  UNIQUE (book_id, locale)
);

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status order_status NOT NULL DEFAULT 'PENDING_PAYMENT',
  currency CHAR(3) NOT NULL DEFAULT 'XOF' CHECK (currency = 'XOF'),
  total_amount BIGINT NOT NULL CHECK (total_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ
);
CREATE INDEX orders_user_created_idx ON orders(user_id, created_at DESC);
CREATE INDEX orders_status_created_idx ON orders(status, created_at DESC);

CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
  book_title_snapshot VARCHAR(300) NOT NULL,
  unit_price_xof BIGINT NOT NULL CHECK (unit_price_xof >= 0),
  UNIQUE (order_id, book_id)
);

CREATE TABLE payment_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  method payment_method NOT NULL,
  payer_phone VARCHAR(32),
  transaction_reference VARCHAR(180) NOT NULL,
  proof_object_key TEXT,
  status payment_status NOT NULL DEFAULT 'SUBMITTED',
  reviewed_by UUID REFERENCES users(id) ON DELETE RESTRICT,
  reviewed_at TIMESTAMPTZ,
  review_note TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (method, transaction_reference),
  CHECK (
    (status = 'SUBMITTED' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR (status <> 'SUBMITTED' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
  )
);
CREATE INDEX payment_submissions_review_idx ON payment_submissions(status, submitted_at);

-- An entitlement is permanent by default and independent from catalogue publication.
CREATE TABLE library_entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
  order_item_id UUID NOT NULL UNIQUE REFERENCES order_items(id) ON DELETE RESTRICT,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  suspended_at TIMESTAMPTZ,
  suspension_reason TEXT,
  UNIQUE (user_id, book_id)
);
CREATE INDEX entitlements_user_idx ON library_entitlements(user_id, granted_at DESC);

CREATE TABLE reading_progress (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES books(id) ON DELETE RESTRICT,
  last_page INTEGER NOT NULL DEFAULT 1 CHECK (last_page > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, book_id)
);

CREATE TABLE admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  target_type VARCHAR(80) NOT NULL,
  target_id UUID,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX admin_audit_logs_created_idx ON admin_audit_logs(created_at DESC);
CREATE INDEX admin_audit_logs_target_idx ON admin_audit_logs(target_type, target_id);

CREATE FUNCTION set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER users_set_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER books_set_updated_at BEFORE UPDATE ON books FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER orders_set_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
