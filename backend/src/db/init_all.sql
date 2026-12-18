-- MailIQ Complete Idempotent Database Schema
-- Combines schema.sql + add_scheduled_calls.sql + migrate_triage_results.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid VARCHAR(128) UNIQUE NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  is_registered BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_firebase_uid ON users(firebase_uid);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);

-- 2. GMAIL TOKENS TABLE
CREATE TABLE IF NOT EXISTS gmail_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  expiry_date BIGINT,
  gmail_email VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)
);

-- 3. CALL LOGS TABLE (Circuit breaker)
CREATE TABLE IF NOT EXISTS call_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_email VARCHAR(255) NOT NULL,
  subject TEXT,
  triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_call_logs_user_sender_time
  ON call_logs(user_id, sender_email, triggered_at);

-- 4. KEYWORD FILTERS TABLE
CREATE TABLE IF NOT EXISTS keyword_filters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  keyword VARCHAR(100) NOT NULL,
  heading VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_keyword_filters_user_id ON keyword_filters(user_id);

-- 5. SCHEDULED CALLS TABLE
CREATE TABLE IF NOT EXISTS scheduled_calls (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_email     VARCHAR(320) NOT NULL,
  subject          TEXT NOT NULL,
  phone            VARCHAR(20) NOT NULL,
  fire_at          TIMESTAMPTZ NOT NULL,
  deadline_at      TIMESTAMPTZ,
  gmail_message_id VARCHAR(255),
  status           VARCHAR(20) NOT NULL DEFAULT 'pending',
  call_sid         VARCHAR(64),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE scheduled_calls
  ADD COLUMN IF NOT EXISTS gmail_message_id VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_scheduled_calls_pending
  ON scheduled_calls (status, fire_at)
  WHERE status = 'pending';

-- 6. TRIAGE RESULTS TABLE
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
