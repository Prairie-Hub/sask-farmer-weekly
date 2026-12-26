# BALER AI — Security, Privacy & Threat Model Assessment

**Updated:** 2026-12-26  
> **Scope Notice:** This document summarizes implemented technical security and privacy controls. Formal legal attestation under PIPEDA or Saskatchewan privacy statutes requires qualified Canadian legal counsel.

---

## 1. Security Controls Implemented & Verified

| Control | Implementation | Verification |
|---|---|---|
| **Signed Sessions (`SEC-01`)** | Web-Crypto HMAC-SHA256 tokens (`functions/api/_session.js`) issued via `HttpOnly; Secure; SameSite=Lax` cookie (`baler_session`) + `X-Baler-Session` header with constant-time signature comparison & 7-day expiry | Tampered/expired tokens rejected `401` (`test_baler_ai.py`) |
| **Hardened Login (`SEC-02`)** | `functions/api/login.js` enforces PBKDF2-SHA256 (`100,000` iter) and rejects passwordless Google-only accounts (`401 needsGoogleAuth: true`) | Verified (`test_baler_ai.py`) |
| **Google OAuth** | Server-side ID token verification (`aud`, `iss`, `email_verified`, `exp`) in `functions/api/google-auth.js` issuing signed session cookies | Production active |
| **User Data Isolation** | Per-email KV partitioning (`farms:<email>`, `scenarios:<email>`, `ai_convs:<email>`) with `403` cross-user denial | Verified (`test_baler_ai.py`) |
| **User Privacy Controls (`SEC-03`)** | Granular `aiSharing` consent checkboxes, `GET /api/farms?export=1` full JSON export, and `POST action: delete_all_user_data` cloud purge | Verified (`test_baler_ai.py`) |
| **HTTP Security Headers** | `_headers` enforces HSTS (preload), `Content-Security-Policy`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` | Active on Cloudflare Pages |
| **AI & Content Guardrails** | Prompt-injection / SQLi blocker (`logs:ai_events`), Health Canada PMRA label guard, KV daily rate limits (`429`), anti-spoofing forced tiers (`user_submitted`, `pending_review`), immutable `audit:admin_log` | Verified (`test_baler_ai.py`) |
| **Secrets Hygiene** | Zero API keys in frontend JS or Git history; `.env.example` documents required Cloudflare Pages secrets (`SESSION_SECRET`, `ADMIN_API_KEY`, `REQUIRE_SIGNED_SESSION`) | Verified |

---

## 2. Production Hardening Checklist (Operator Action)
1. In Cloudflare Pages (`baler-twine` -> Settings -> Environment Variables), configure:
   - `SESSION_SECRET`: 64-char random hex secret
   - `ADMIN_API_KEY`: strong second-factor admin moderation key
   - `REQUIRE_SIGNED_SESSION`: set `"true"` once all existing clients have signed in with signed cookies
2. Review automated Google Drive backups (`G:\My Drive\Ruwinda\Bailertwine`) and periodic KV snapshot exports (`scripts/fetch_subscribers.py`).
