/*
# PlasticTrace AI — core schema

## Overview
Creates the data model for an AI-powered plastic waste management platform.
Each record is owned by the authenticated admin who created it (multi-tenant-safe).
All tables use RLS with owner-scoped policies.

## Tables

1. collectors
   - Registered waste collectors. Owner-scoped.
   - id (uuid pk), name, location, phone, created_at, user_id (owner)

2. collections
   - A raw collection event: collector drops off plastic.
   - id, collector_id (fk collectors), location, weight_kg, collected_at,
     image_path (storage path or data url), notes, user_id, created_at

3. batches
   - A processed batch derived from a collection. Has a generated batch id + QR.
   - id, batch_code (unique human-readable), collection_id (fk), qr_path,
     status (collected/ai_analyzed/approved/manufacturing/completed/rejected),
     user_id, created_at, updated_at

4. ai_results
   - The AI classification output for a batch.
   - id, batch_id (fk), plastic_type, confidence, contamination_pct,
     moisture_pct, quality_score, status (accepted/rejected), recommendation,
     raw (jsonb for full prediction payload), created_at

5. decisions
   - The decision-engine outcome for a batch (derived from ai_results).
   - id, batch_id (fk), decision (accepted/rejected), action (paver/recycling/
     road_mix/none), reason, user_id, created_at

6. reports
   - Audit trail of generated reports (pdf/excel).
   - id, kind (pdf/excel), filters (jsonb), generated_by (user_id), created_at

## Security
- RLS enabled on every table.
- 4 CRUD policies per table, scoped to `TO authenticated` with
  `auth.uid() = user_id` ownership checks.
- Owner columns default to `auth.uid()` so inserts that omit user_id succeed.
*/

CREATE TABLE IF NOT EXISTS collectors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location text NOT NULL,
  phone text,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE collectors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_collectors" ON collectors;
CREATE POLICY "select_own_collectors" ON collectors FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_collectors" ON collectors;
CREATE POLICY "insert_own_collectors" ON collectors FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_collectors" ON collectors;
CREATE POLICY "update_own_collectors" ON collectors FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_collectors" ON collectors;
CREATE POLICY "delete_own_collectors" ON collectors FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collector_id uuid REFERENCES collectors(id) ON DELETE SET NULL,
  collector_name text NOT NULL,
  location text NOT NULL,
  weight_kg numeric(10,2) NOT NULL CHECK (weight_kg >= 0),
  collected_at timestamptz NOT NULL DEFAULT now(),
  image_path text,
  notes text,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_collections" ON collections;
CREATE POLICY "select_own_collections" ON collections FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_collections" ON collections;
CREATE POLICY "insert_own_collections" ON collections FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_collections" ON collections;
CREATE POLICY "update_own_collections" ON collections FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_collections" ON collections;
CREATE POLICY "delete_own_collections" ON collections FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code text UNIQUE NOT NULL,
  collection_id uuid NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  qr_path text,
  status text NOT NULL DEFAULT 'collected'
    CHECK (status IN ('collected','ai_analyzed','approved','manufacturing','completed','rejected')),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE batches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_batches" ON batches;
CREATE POLICY "select_own_batches" ON batches FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_batches" ON batches;
CREATE POLICY "insert_own_batches" ON batches FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_batches" ON batches;
CREATE POLICY "update_own_batches" ON batches FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_batches" ON batches;
CREATE POLICY "delete_own_batches" ON batches FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS ai_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  plastic_type text NOT NULL,
  confidence numeric(5,2) NOT NULL CHECK (confidence >= 0 AND confidence <= 100),
  contamination_pct numeric(5,2) NOT NULL CHECK (contamination_pct >= 0 AND contamination_pct <= 100),
  moisture_pct numeric(5,2) NOT NULL CHECK (moisture_pct >= 0 AND moisture_pct <= 100),
  quality_score integer NOT NULL CHECK (quality_score >= 0 AND quality_score <= 100),
  status text NOT NULL CHECK (status IN ('accepted','rejected')),
  recommendation text NOT NULL,
  raw jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE ai_results ENABLE ROW LEVEL SECURITY;

-- ai_results has no direct user_id; scope through batches.
DROP POLICY IF EXISTS "select_own_ai_results" ON ai_results;
CREATE POLICY "select_own_ai_results" ON ai_results FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM batches b WHERE b.id = ai_results.batch_id AND b.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "insert_own_ai_results" ON ai_results;
CREATE POLICY "insert_own_ai_results" ON ai_results FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM batches b WHERE b.id = ai_results.batch_id AND b.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "update_own_ai_results" ON ai_results;
CREATE POLICY "update_own_ai_results" ON ai_results FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM batches b WHERE b.id = ai_results.batch_id AND b.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "delete_own_ai_results" ON ai_results;
CREATE POLICY "delete_own_ai_results" ON ai_results FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM batches b WHERE b.id = ai_results.batch_id AND b.user_id = auth.uid())
  );

CREATE TABLE IF NOT EXISTS decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  decision text NOT NULL CHECK (decision IN ('accepted','rejected')),
  action text NOT NULL CHECK (action IN ('paver','recycling','road_mix','none')),
  reason text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE decisions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_decisions" ON decisions;
CREATE POLICY "select_own_decisions" ON decisions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_decisions" ON decisions;
CREATE POLICY "insert_own_decisions" ON decisions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_decisions" ON decisions;
CREATE POLICY "update_own_decisions" ON decisions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_decisions" ON decisions;
CREATE POLICY "delete_own_decisions" ON decisions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('pdf','excel')),
  filters jsonb,
  generated_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_reports" ON reports;
CREATE POLICY "select_own_reports" ON reports FOR SELECT
  TO authenticated USING (auth.uid() = generated_by);
DROP POLICY IF EXISTS "insert_own_reports" ON reports;
CREATE POLICY "insert_own_reports" ON reports FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = generated_by);
DROP POLICY IF EXISTS "update_own_reports" ON reports;
CREATE POLICY "update_own_reports" ON reports FOR UPDATE
  TO authenticated USING (auth.uid() = generated_by) WITH CHECK (auth.uid() = generated_by);
DROP POLICY IF EXISTS "delete_own_reports" ON reports;
CREATE POLICY "delete_own_reports" ON reports FOR DELETE
  TO authenticated USING (auth.uid() = generated_by);

CREATE INDEX IF NOT EXISTS idx_collections_user ON collections(user_id);
CREATE INDEX IF NOT EXISTS idx_batches_user ON batches(user_id);
CREATE INDEX IF NOT EXISTS idx_batches_code ON batches(batch_code);
CREATE INDEX IF NOT EXISTS idx_ai_results_batch ON ai_results(batch_id);
CREATE INDEX IF NOT EXISTS idx_decisions_batch ON decisions(batch_id);