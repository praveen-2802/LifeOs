/*
# Add user accounts (multi-user auth) to LifeOS

1. Modified Tables
- `documents`: new column `user_id` (uuid, nullable during transition, defaults to the
  signed-in user, references auth.users, cascades on account deletion).
- `reminders`: new column `user_id` (same definition).

2. Why
The app now has email/password sign-in. Each signed-in user sees and manages only
their own documents and reminders. The DEFAULT auth.uid() means the app can insert
rows without explicitly passing the owner — the database fills it from the session.

3. Legacy data handling
The app previously ran without accounts, so a few rows exist with no owner
(user_id IS NULL). Those rows remain readable by any signed-in user (shared legacy
data) and become owned by whoever updates them. No data is deleted or lost.

4. Security changes
- Permissive anon policies replaced with owner-scoped policies for authenticated users.
- Anon privileges revoked: unauthenticated visitors can no longer read or write app data.
- Grants: SELECT/INSERT/UPDATE/DELETE to authenticated and service_role only.

5. Notes
- Idempotent: IF NOT EXISTS guards, policies dropped before creation.
*/

ALTER TABLE documents
  ADD COLUMN IF NOT EXISTS user_id uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE reminders
  ADD COLUMN IF NOT EXISTS user_id uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS documents_user_id_idx ON documents(user_id);
CREATE INDEX IF NOT EXISTS reminders_user_id_idx ON reminders(user_id);

-- Documents: owner-scoped, legacy (ownerless) rows readable by signed-in users
DROP POLICY IF EXISTS "documents_select" ON documents;
DROP POLICY IF EXISTS "documents_insert" ON documents;
DROP POLICY IF EXISTS "documents_update" ON documents;
DROP POLICY IF EXISTS "documents_delete" ON documents;

CREATE POLICY "documents_select" ON documents FOR SELECT
TO authenticated USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "documents_insert" ON documents FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "documents_update" ON documents FOR UPDATE
TO authenticated USING (auth.uid() = user_id OR user_id IS NULL) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "documents_delete" ON documents FOR DELETE
TO authenticated USING (auth.uid() = user_id OR user_id IS NULL);

-- Reminders: same pattern
DROP POLICY IF EXISTS "reminders_select" ON reminders;
DROP POLICY IF EXISTS "reminders_insert" ON reminders;
DROP POLICY IF EXISTS "reminders_update" ON reminders;
DROP POLICY IF EXISTS "reminders_delete" ON reminders;

CREATE POLICY "reminders_select" ON reminders FOR SELECT
TO authenticated USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "reminders_insert" ON reminders FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "reminders_update" ON reminders FOR UPDATE
TO authenticated USING (auth.uid() = user_id OR user_id IS NULL) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "reminders_delete" ON reminders FOR DELETE
TO authenticated USING (auth.uid() = user_id OR user_id IS NULL);

-- Privileges: authenticated + service_role only
REVOKE ALL ON documents FROM anon;
REVOKE ALL ON reminders FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON documents TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON reminders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON documents TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON reminders TO service_role;
