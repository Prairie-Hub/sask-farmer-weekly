# BALER AI — Deployment, Backup & Rollback Guide

**Production Domain:** `https://balertwine.ca/`  
**Hosting:** Cloudflare Pages (`baler-twine`) + Advanced Mode `_worker.js` + KV (`SUBSCRIBERS_KV`) + Workers AI (`AI`)

---

## 1. Standard Build, Verification & Deployment Sequence

Always execute from `/home/antigravity/Prairie-Hub/sask-farmer-weekly`:

```bash
# 1. Sync latest source
git pull --ff-only origin main

# 2. Rebuild modular economics bundle (after any /src/economics/ edit)
python3 scripts/bundle_economics.py

# 3. Sync SEO, 53 static HTML containers, SQLite/history JSON, and RAG index
python3 scripts/publish_edition.py --sync-seo
python3 scripts/sync_static_html.py
python3 scripts/db_store.py --ingest --with-live-boc --export-history
python3 scripts/db_migrations.py
python3 scripts/build_rag_index.py

# 4. Run ALL mandatory quality & regression gates
python3 audit_consistency.py
node tests/test_economics.mjs
python3 tests/test_baler_ai.py
python3 scripts/qa_layout.py --screenshots-dir /tmp/bt_qa

# 5. Deploy ONLY after every test and 18-page QA passes
python3 scripts/deploy_cloudflare.py

# 6. Verify live production site
python3 scripts/qa_layout.py --url https://balertwine.ca/
```

`scripts/deploy_cloudflare.py` automatically:
1. Compiles `src/economics/*`, `functions/api/_session.js`, `functions/_middleware.js`, and all 11 `functions/api/*.js` routes into `_worker.js` and validates it with `node --check`.
2. Uploads changed assets (`index.html`, `styles.css`, `app.js`, `lib/`, `src/`, `data/`, `assets/`) to Cloudflare Pages (`baler-twine`).
3. Triggers automatic Google Drive backup (`scripts/backup_site.py`) to `G:\My Drive\Ruwinda\Bailertwine`.

---

## 2. Environment Variables (`.env.example`)
Set in Cloudflare Pages -> Settings -> Environment Variables (never commit real secrets):
- `CLOUDFLARE_API_TOKEN` (CI/deploy token)
- `SESSION_SECRET` (HMAC-SHA256 session signing key)
- `REQUIRE_SIGNED_SESSION` (`"true"` once production cookies are rotated)
- `ADMIN_EMAILS` (`balertwineweekly@gmail.com,ruwindafdo@gmail.com`)
- `ADMIN_API_KEY` (2FA header for `/api/admin`)
- `LIVE_PAYMENTS_ENABLED="false"`, `PLANS_UI_ENABLED="false"` (until monetization is explicitly enabled)

---

## 3. Rollback & Disaster Recovery Procedure
1. **Instant Cloudflare Pages Rollback:** In Cloudflare Dashboard -> Workers & Pages -> `baler-twine` -> Deployments, click **Rollback to this deployment** on the prior known-good deployment ID (zero-downtime rollback in <10 seconds).
2. **Git Checkpoint Rollback:**
   ```bash
   git log --oneline -n 10
   git revert <commit_hash>   # or git checkout <checkpoint_hash>
   python3 scripts/bundle_economics.py && node tests/test_economics.mjs && python3 tests/test_baler_ai.py
   python3 scripts/deploy_cloudflare.py
   ```
3. **Full Off-Site Disaster Restore from Google Drive:** Run `python3 scripts/restore_balertwine.py` against the latest verified archive in `G:\My Drive\Ruwinda\Bailertwine`.
