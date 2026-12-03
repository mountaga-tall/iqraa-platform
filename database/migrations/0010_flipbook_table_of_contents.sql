-- Store the PDF outline as a navigable table of contents in the Flipbook.
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS toc JSONB NOT NULL DEFAULT '[]'::jsonb;
