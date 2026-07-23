-- Add scheduled_calls table for 3-hours-before-deadline call scheduling
-- Run this against mailiq_db after the original schema.sql

CREATE TABLE IF NOT EXISTS scheduled_calls (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sender_email  VARCHAR(320) NOT NULL,
    subject       TEXT NOT NULL,
    phone         VARCHAR(20) NOT NULL,           -- user's registered phone number
    fire_at       TIMESTAMPTZ NOT NULL,           -- deadline_datetime - 3 hours
    deadline_at   TIMESTAMPTZ,                    -- original deadline from AI
    status        VARCHAR(20) NOT NULL DEFAULT 'pending',  -- pending | processing | done | failed
    call_sid      VARCHAR(64),                    -- Twilio call SID (set after firing)
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scheduled_calls_pending
    ON scheduled_calls (status, fire_at)
    WHERE status = 'pending';
