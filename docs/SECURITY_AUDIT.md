# BALER AI — Security, Privacy & Threat Model Audit (`Phase Zero`)

**Audit Date:** 2026-12-26  
**Scope:** Authentication, session management, API authorization, Cloudflare Pages & KV configuration, AI prompt-injection/PMRA defenses, client-side storage, HTTP security headers, and Canadian privacy obligations (PIPEDA / Saskatchewan scope).

> **Important Compliance Note:** This document is a technical security and privacy engineering assessment — NOT a legal certification of PIPEDA or provincial regulatory compliance. Formal legal compliance requires review by qualified Canadian privacy counsel.

---

## 1. Existing Security Controls Verified in Code

| Control Area | Current Implementation | Audit Verdict |
|---|---|---|
| **Password Hashing** | PBKDF2-SHA256 (`100,000` iterations, random hex salt) in `functions/api/subscribe.js` & `login.js` | **Solid** — industry-standard Web Crypto PBKDF2 |
| **Google OAuth** | Server-side verification of `id_token`, `aud`, `iss`, `email_verified`, `exp` via `oauth2.googleapis.com/tokeninfo` in `functions/api/google-auth.js` | **Solid** — real token verification |
| **AI Prompt Injection Guard** | Regex guard in `functions/api/ai-chat.js` blocking instruction overrides, SQLi attempts, and secret exfiltration; logged to `logs:ai_events` | **Solid** — verified by `test_baler_ai.py` |
| **PMRA Regulatory Guard** | Blocks chemical mixing/tank-mix/application rate generation and cites official Health Canada PMRA label search | **Solid** — verified by `test_baler_ai.py` |
| **Rate Limiting** | KV daily AI request counter with `48h` TTL (`ratelimit:ai:<user>:<day>`) returning `429` | **Solid** — verified by `test_baler_ai.py` |
| **Anti-Spoofing on Inputs/Directory** | `functions/api/inputs.js` forces `verificationTier = 'user_submitted'`; `directory.js` forces `moderationStatus = 'pending_review'` | **Solid** — prevents client tier spoofing |
| **Transport & Security Headers** | HTTPS enforced via Cloudflare; `_headers` sets `HSTS` (preload), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` | **Good** — missing `Content-Security-Policy` |
| **Secrets Hygiene** | No API keys hardcoded in frontend JS or committed in repo; `.env.example` documents required env vars | **Solid** |

---

## 2. Critical & Medium Security Vulnerabilities Reproduced

### `SEC-01` (CRITICAL) — Unsigned `X-Baler-User` Header Spoofing Risk
- **Files:** `functions/api/farms.js:21`, `functions/api/ai-chat.js`, `functions/api/admin.js:25`.
- **Threat:** Farm profiles (acreage, costs, land rent, yields, fertilizer programs) are commercially sensitive. Relying solely on a client-supplied `X-Baler-User` header without a cryptographic server-issued session token allows an attacker who knows a farmer's email to craft API requests impersonating that email.
- **Remediation:**
  1. Introduce `functions/api/_session.js` creating HMAC-SHA256 signed session tokens (`payload.signature`, 7-day expiry, `HttpOnly; Secure; SameSite=Lax` cookie `baler_session` + response token for `X-Baler-Session` header).
  2. Issue signed tokens from `/api/login`, `/api/subscribe`, and `/api/google-auth`.
  3. Verify signed session tokens in `/api/farms`, `/api/ai-chat`, and `/api/admin`: reject invalid/tampered/expired tokens with `401`, require matching identity for user-scoped KV keys, and enforce signed session + `ADMIN_API_KEY` (when configured) on `/api/admin`.

### `SEC-02` (CRITICAL) — Passwordless Gmail Login Bypass
- **File:** `functions/api/login.js:68-88`.
- **Threat:** Accounts created via Google OAuth have `passwordHash: null`. Posting `{ email: "victim@gmail.com" }` to `/api/login` bypasses password checking and returns `200 OK`.
- **Remediation:** Require `record.passwordHash && record.passwordSalt` on `/api/login`; if absent, return `401` instructing the user to authenticate via Google Sign-In (`/api/google-auth`).

### `SEC-03` (MEDIUM) — User Privacy Controls (Data Export & Erasure) + CSP Header
- **Files:** `functions/api/farms.js`, `lib/baler-ai.js`, `_headers`.
- **Threat / Gap:** Under PIPEDA Fair Information Principles (Individual Access & Safeguards), farmers should be able to export all stored farm profiles/scenarios and permanently purge their cloud & local data on demand.
- **Remediation:**
  1. Add `export_all` and `delete_all_user_data` actions to `/api/farms` (wiping `farms:<email>`, `scenarios:<email>`, and `ai_convs:<email>` in Cloudflare KV) plus one-click buttons in `#farm-profiles`.
  2. Add a safe `Content-Security-Policy` header in `_headers` compatible with Cloudflare Pages, Leaflet/ECCC WMS radar tiles, and Google Identity Services.
  3. Keep sensitive financial fields optional during onboarding and clearly disclose local browser storage vs encrypted HTTPS/KV account sync.

---

## 3. STRIDE Threat Model Summary

| Threat | Attack Vector | Mitigation |
|---|---|---|
| **Spoofing** | Forged `X-Baler-User` header or passwordless `/api/login` | HMAC-SHA256 signed session cookie/token (`_session.js`) + block passwordless `/api/login` |
| **Tampering** | Client sends `verificationTier: verified_supplier` or `moderationStatus: approved` | Server-side forced values in `inputs.js` & `directory.js`; input clamping & schema validation |
| **Repudiation** | Admin alters listings/quotes without trace | Immutable `audit:admin_log` in KV recording `ts`, `actor`, `action`, `target`, `detail` |
| **Information Disclosure** | Cross-user KV read (`farms:other@email`) or prompt injection leaking system prompt | Strict identity match (`403`) + signed sessions + AI prompt injection blocker + no secrets in client |
| **Denial of Service** | AI token exhaustion spam | KV per-user/IP daily rate limits (`429`) + payload size caps |
| **Elevation of Privilege** | Non-admin hitting `/api/admin` | Role allowlist (`ADMIN_EMAILS`) + signed session + optional `ADMIN_API_KEY` 2FA header |

## 2027-01-02 — P0–P3 Legal Compliance, Auth-Gate Hardening & Independent 4-Agent Re-Audit
- **Deployed Commits:** `1ed9c84` (deploy `96b63df1-0d05-4c54-b7b4-2e64c1243d6b`) and `ad5a341` (deploy `c7d3793e-8070-4143-ac45-0e4767cf76d7`) → `https://balertwine.ca/`.
- **Critical Security Fixes:** Blocked passwordless `POST /api/subscribe` bypass (`400 needsGoogleAuth`) and unauthenticated overwrites (`409`); added Origin checks to `google-auth.js` & `logout.js`; removed hardcoded `ruwindafdo@gmail.com` from runtime code and made `ADMIN_EMAILS`/`ADMIN_API_KEY` fail-closed; aligned CSP `connect-src` across `_middleware.js` and `_headers`; stopped persisting `sessionToken` in `localStorage`; added route-level `401` on `/api/ocr-extract`; implemented paginated `DELETE /api/farms?all=1` full erasure + `session.js` invalidation + SW/IndexedDB wipe.
- **CASL (P0 #1 & #2):** Strict `=== true` opt-in, `consentAudit` + bounded `consentLog`, returning Google consent preservation, explicit `#mkt-alert-consent` & `smsConsent`, RFC 8058 One-Click `POST /api/unsubscribe`, `scripts/casl_config.py` mailing-address guard, per-recipient tokenized links, zero `"Reply STOP"`, intact compact SMS opt-out URLs.
- **Re-Audit Outcome:** **0 FAIL** remaining across P0–P3 (P0 #3 canola disease guide images intentionally held untouched pending owner copyright decision; `BALERTWINE_MAILING_ADDRESS` required before live email blasts).
- **Report Emailed:** Sent HTML Post-Remediation Legal & Compliance Audit Report to `ruwindafdo@gmail.com` (`ID=1a2d5c4ef494d89e`).
