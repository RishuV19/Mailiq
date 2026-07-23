#!/usr/bin/env python3
"""
make_call.py — Free Python Twilio voice call script (no npm Twilio package needed).

Reads all config from environment variables (never from CLI args, to avoid secrets in ps output):
  TWILIO_ACCOUNT_SID   — Twilio Account SID
  TWILIO_AUTH_TOKEN    — Twilio Auth Token
  TWILIO_PHONE_NUMBER  — Your Twilio "from" number (E.164)
  CALL_TO              — The recipient phone number (E.164)
  CALL_MESSAGE         — The message to speak

Outputs on success:  SID:<call_sid>
Outputs on failure:  ERROR:<message>
Exit code: 0 = success, 1 = failure
"""

import os
import sys
from twilio.rest import Client


def sanitize_message(msg: str) -> str:
    """Strip XML-special chars to keep TwiML safe."""
    return (
        msg.replace("&", "and")
           .replace("<", "")
           .replace(">", "")
           .replace('"', "")
           .replace("'", "")
           .strip()
    )


def main():
    # ── Read env vars ────────────────────────────────────────────────────────
    account_sid   = os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
    auth_token    = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
    from_number   = os.environ.get("TWILIO_PHONE_NUMBER", "").strip()
    to_number     = os.environ.get("CALL_TO", "").strip()
    raw_message   = os.environ.get("CALL_MESSAGE", "Urgent deadline alert. Please check your email immediately.").strip()

    # ── Validate ────────────────────────────────────────────────────────────
    missing = []
    if not account_sid:  missing.append("TWILIO_ACCOUNT_SID")
    if not auth_token:   missing.append("TWILIO_AUTH_TOKEN")
    if not from_number:  missing.append("TWILIO_PHONE_NUMBER")
    if not to_number:    missing.append("CALL_TO")

    if missing:
        print(f"ERROR:Missing environment variables: {', '.join(missing)}", flush=True)
        sys.exit(1)

    message = sanitize_message(raw_message)
    if not message:
        message = "Urgent deadline alert. Please check your email immediately."

    # ── Build TwiML ──────────────────────────────────────────────────────────
    twiml = (
        f'<Response>'
        f'<Say voice="alice">{message}</Say>'
        f'</Response>'
    )

    # ── Place the call ───────────────────────────────────────────────────────
    try:
        client = Client(account_sid, auth_token)
        call = client.calls.create(
            to=to_number,
            from_=from_number,
            twiml=twiml,
        )
        # Success: print the SID so Node.js can parse it
        print(f"SID:{call.sid}", flush=True)
        sys.exit(0)

    except Exception as e:
        print(f"ERROR:{str(e)}", flush=True)
        sys.exit(1)


if __name__ == "__main__":
    main()
