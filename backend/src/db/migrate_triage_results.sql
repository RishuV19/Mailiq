-- Migration: Add triage_results table and gmail_message_id to scheduled_calls
-- Run: psql $DATABASE_URL -f src/db/migrate_triage_results.sql

-- ============================================================
-- TRIAGE RESULTS TABLE
-- Persists AI triage output per Gmail message per user.
-- 'called' flips to TRUE once a Twilio call is confirmed placed.
-- ============================================================
CREATE TABLE IF NOT EXISTS triage_results (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  gmail_message_id  VARCHAR(255) NOT NULL,
  is_real_deadline  BOOLEAN NOT NULL DEFAULT FALSE,
  action_required   TEXT,
  deadline_datetime TEXT,
  reasoning         TEXT,
  trigger_call      BOOLEAN NOT NULL DEFAULT FALSE,
  called            BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, gmail_message_id)
);

CREATE INDEX IF NOT EXISTS idx_triage_results_user_id
  ON triage_results(user_id);

-- ============================================================
-- Add gmail_message_id to scheduled_calls
-- Lets the scheduler mark the right triage_result as called.
-- ============================================================
ALTER TABLE scheduled_calls
  ADD COLUMN IF NOT EXISTS gmail_message_id VARCHAR(255);
