-- Private bucket for master PDFs, derived page images and book covers.
-- The browser must never receive a public storage URL for this bucket.

BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('iqraa-books-private', 'iqraa-books-private', false, 52428800,
        ARRAY['application/pdf', 'image/webp', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- No anon/authenticated storage.objects policies are created.
-- All book uploads and reads go through server routes using the server-only service role.

COMMIT;
