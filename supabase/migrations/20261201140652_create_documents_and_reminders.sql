/*
# Create documents and reminders tables for DocLens AI

1. New Tables
- `documents` — uploaded documents and their AI analysis results.
  - `id` (uuid, primary key)
  - `name` (text, not null) — original file name
  - `file_type` (text, not null) — pdf, png, jpg, docx, txt, etc.
  - `file_size` (bigint, not null) — size in bytes
  - `text_content` (text) — extracted plain text used for analysis
  - `preview_data` (text) — small base64 data URL for image previews (nullable)
  - `analysis` (jsonb) — AI analysis result: summary, key points, dates, action items, suggested reminders, document type
  - `page_count` (int) — page/section count where known
  - `created_at` (timestamp)
- `reminders` — smart reminders extracted from or created for documents.
  - `id` (uuid, primary key)
  - `document_id` (uuid, nullable, references documents on delete set null)
  - `title` (text, not null)
  - `notes` (text)
  - `due_date` (date, not null)
  - `priority` (text, not null, default 'medium') — low | medium | high
  - `status` (text, not null, default 'upcoming') — upcoming | completed
  - `completed_at` (timestamp)
  - `created_at` (timestamp)

2. Indexes
- `reminders_document_id_idx` on reminders(document_id)
- `reminders_due_date_idx` on reminders(due_date)
- `documents_created_at_idx` on documents(created_at desc)

3. Security
- Single-tenant app with no sign-in: enable RLS and allow anon + authenticated full CRUD
  with USING/WITH CHECK (true), which is intentional for this shared local workspace data.
- Grant SELECT/INSERT/UPDATE/DELETE to anon and authenticated so the Data API works.
- Grant service_role access for any server-side use.

4. Notes
- No auth flow is built for this app; policies intentionally target anon + authenticated.
- `document_id` uses ON DELETE SET NULL so deleting a document keeps its reminders.
*/

CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  file_type text NOT NULL,
  file_size bigint NOT NULL DEFAULT 0,
  text_content text,
  preview_data text,
  analysis jsonb,
  page_count int,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES documents(id) ON DELETE SET NULL,
  title text NOT NULL,
  notes text,
  due_date date NOT NULL,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  status text NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming','completed')),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reminders_document_id_idx ON reminders(document_id);
CREATE INDEX IF NOT EXISTS reminders_due_date_idx ON reminders(due_date);
CREATE INDEX IF NOT EXISTS documents_created_at_idx ON documents(created_at DESC);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON documents TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON reminders TO anon, authenticated;

DROP POLICY IF EXISTS "documents_select" ON documents;
CREATE POLICY "documents_select" ON documents FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "documents_insert" ON documents;
CREATE POLICY "documents_insert" ON documents FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "documents_update" ON documents;
CREATE POLICY "documents_update" ON documents FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "documents_delete" ON documents;
CREATE POLICY "documents_delete" ON documents FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "reminders_select" ON reminders;
CREATE POLICY "reminders_select" ON reminders FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "reminders_insert" ON reminders;
CREATE POLICY "reminders_insert" ON reminders FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "reminders_update" ON reminders;
CREATE POLICY "reminders_update" ON reminders FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "reminders_delete" ON reminders;
CREATE POLICY "reminders_delete" ON reminders FOR DELETE
TO anon, authenticated USING (true);
