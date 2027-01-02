#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Deploy Baler Twine static site + Pages Functions directly to Cloudflare Pages via official REST API."""

from __future__ import annotations

import base64
import hashlib
import json
import mimetypes
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import uuid

SITE_DIR = Path(__file__).resolve().parent.parent
ACCOUNT_ID = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "1531dcf1c195a26c83d17c9af3df847f")
PROJECT_NAME = os.environ.get("CLOUDFLARE_PAGES_PROJECT", "baler-twine")
API_BASE = "https://api.cloudflare.com/client/v4"

ROOT_ALLOW_FILES = {
    "index.html",
    "login.html",
    "styles.css",
    "modern-prairie.css",
    "app.js",
    "modern-prairie.js",
    "robots.txt",
    "sitemap.xml",
    "rss.xml",
    "google0f2696c92750283a.html",
    "manifest.webmanifest",
    "sw.js",
    "favicon.ico",
    "LICENSE",
}

ALLOW_DIRS = {
    "assets",  # includes assets/icon-192.png, assets/icon-512.png, assets/vendor/images/*
    "data",
    "lib",
    "src",
    "markets",
    "equipment",
    "inputs",
    "grants",
    "weather",
    "issues",
    "tools",
    "carryover",
    "varieties",
    "accessibility",
    "terms",
    "privacy",
    "refunds",
    "copyright",
}

SKIP_FILENAMES = {
    "bale_twine.db",
    "bale_twine.db-wal",
    "bale_twine.db-shm",
    "social_kit_latest.md",
    "ai_learning_log.json",
    "image_history.json",
    "verified_links.json",
    "db_summary.json",
    "balertwine_inputs_tab.json",
}

SKIP_REL_PREFIXES = (
    "data/inputs_agent/",
)

EXTRA_MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".svg": "image/svg+xml",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".webmanifest": "application/manifest+json; charset=utf-8",
}


def _mime_for(path: Path) -> str:
    ext = path.suffix.lower()
    if ext in EXTRA_MIME:
        return EXTRA_MIME[ext]
    if path.name == "LICENSE":
        return "text/plain; charset=utf-8"
    guessed, _ = mimetypes.guess_type(str(path))
    return guessed or "application/octet-stream"


def _collect_assets() -> list[tuple[str, Path]]:
    files: list[tuple[str, Path]] = []
    for name in sorted(ROOT_ALLOW_FILES):
        p = SITE_DIR / name
        if p.is_file():
            files.append((f"/{name}", p))
    for dname in sorted(ALLOW_DIRS):
        dpath = SITE_DIR / dname
        if not dpath.is_dir():
            continue
        for p in sorted(dpath.rglob("*")):
            if not p.is_file():
                continue
            if p.name.startswith(".") or p.name in SKIP_FILENAMES or p.suffix.lower() in {".db", ".sqlite", ".py"}:
                continue
            rel = p.relative_to(SITE_DIR).as_posix()
            if rel.startswith(SKIP_REL_PREFIXES):
                continue
            files.append((f"/{rel}", p))
    return files


def _wrap_function_module(src: str, var_name: str) -> str:
    """Wrap a standalone Cloudflare Pages Function file in an isolated module IIFE."""
    exports: list[str] = []

    def _repl(match: re.Match[str]) -> str:
        fn_name = match.group(2)
        exports.append(fn_name)
        return f"{match.group(1)}function {fn_name}"

    body = re.sub(r"^\s*import\s+['\"][^'\"]+['\"]\s*;?\s*$", "", src, flags=re.MULTILINE)
    body = re.sub(r"\bexport\s+(async\s+)?function\s+(onRequest\w*)", _repl, body)
    ret_obj = ", ".join(dict.fromkeys(exports))
    return f"const {var_name} = (() => {{\n{body}\nreturn {{ {ret_obj} }};\n}})();\n"


def _build_worker_js() -> str:
    """Compile shared economics engine, functions/_middleware.js, and functions/api/*.js into _worker.js."""
    fn_dir = SITE_DIR / "functions"
    parts: list[str] = [
        "// © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.",
        "// Auto-compiled Cloudflare Pages Advanced Mode Worker from src/economics/ + functions/.",
        "",
    ]

    # Inject shared deterministic Farm Economics Engine + SCIC/CGC Units + Equipment NPV into globalThis for /api/ai-chat
    econ_modules = [
        "src/economics/validation/index.js",
        "src/economics/crop-profitability/index.js",
        "src/economics/fertilizer/index.js",
        "src/economics/crop-rotation/index.js",
        "src/economics/machinery/index.js",
        "src/economics/livestock/index.js",
        "src/economics/cashflow/index.js",
        "src/economics/sensitivity/index.js",
        "src/economics/grain-marketing/index.js",
        "src/economics/harvest/index.js",
        "src/economics/brrm/index.js",
        "src/economics/land/index.js",
        "src/economics/tax/index.js",
        "src/economics/index.js",
        "assets/js/crop_units.js",
        "assets/js/equipment_npv.js",
    ]
    for rel in econ_modules:
        mp = SITE_DIR / rel
        if mp.is_file():
            parts.append(f"// Shared deterministic module: {rel}")
            parts.append(mp.read_text(encoding="utf-8"))

    # Inject shared HMAC session utility if present (functions/api/_session.js -> globalThis.BalerSession)
    sess_path = fn_dir / "api" / "_session.js"
    if sess_path.is_file():
        parts.append("// Shared signed session module: functions/api/_session.js")
        parts.append(sess_path.read_text(encoding="utf-8"))

    # Inject shared Stripe Billing/Tax/Webhook utility if present (functions/api/_stripe.js -> globalThis.BalerStripe)
    stripe_path = fn_dir / "api" / "_stripe.js"
    if stripe_path.is_file():
        parts.append("// Shared Stripe billing module: functions/api/_stripe.js")
        parts.append(stripe_path.read_text(encoding="utf-8"))

    # Inject shared AI Function-Calling Tools & D1/R2 adapter if present (functions/lib/ai-tools.js -> globalThis.BalerAiTools)
    ai_tools_path = fn_dir / "lib" / "ai-tools.js"
    if ai_tools_path.is_file():
        parts.append("// Shared AI tools & D1/R2 module: functions/lib/ai-tools.js")
        parts.append(ai_tools_path.read_text(encoding="utf-8"))

    mw_path = fn_dir / "_middleware.js"
    has_mw = mw_path.is_file()
    if has_mw:
        parts.append(_wrap_function_module(mw_path.read_text(encoding="utf-8"), "_mod_middleware"))

    route_entries: list[tuple[str, str]] = []
    api_dir = fn_dir / "api"
    if api_dir.is_dir():
        for idx, fpath in enumerate(sorted(api_dir.glob("*.js"))):
            if fpath.name.startswith("_"):
                continue
            route = f"/api/{fpath.stem}"
            var_name = f"_mod_api_{idx}"
            parts.append(_wrap_function_module(fpath.read_text(encoding="utf-8"), var_name))
            route_entries.append((route, var_name))

    routes_js = ",\n  ".join(f"{json.dumps(r)}: {v}" for r, v in route_entries)
    mw_call = (
        "return _mod_middleware.onRequest({ request, env, ctx, next: dispatch });"
        if has_mw
        else "return dispatch();"
    )

    parts.append(
        f"""
const _API_ROUTES = {{
  {routes_js}
}};

export default {{
  async fetch(request, env, ctx) {{
    const url = new URL(request.url);
    const dispatch = async () => {{
      const mod = _API_ROUTES[url.pathname];
      if (mod) {{
        const method = request.method.toUpperCase();
        const methodKey = 'onRequest' + method.charAt(0) + method.slice(1).toLowerCase();
        const handler = mod[methodKey] || mod.onRequest;
        if (typeof handler === 'function') {{
          return handler({{ request, env, ctx, next: () => env.ASSETS.fetch(request) }});
        }}
        if (method === 'OPTIONS') {{
          return new Response(null, {{ status: 204 }});
        }}
        return new Response(JSON.stringify({{ ok: false, error: 'Method not allowed' }}), {{
          status: 405,
          headers: {{ 'Content-Type': 'application/json; charset=utf-8' }},
        }});
      }}
      return env.ASSETS.fetch(request);
    }};
    {mw_call}
  }},
}};
"""
    )

    worker_code = "\n".join(parts)

    # Verify syntax with Node before uploading
    with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False, encoding="utf-8") as tmp:
        tmp.write(worker_code)
        tmp_path = tmp.name
    try:
        subprocess.run(["node", "--check", tmp_path], check=True, capture_output=True, text=True)
    finally:
        Path(tmp_path).unlink(missing_ok=True)

    return worker_code


def _api_json(url: str, token: str, method: str = "GET", payload: object | None = None) -> dict:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"Authorization": f"Bearer {token}"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {e.code} {url}: {body[:500]}") from e


def _encode_multipart(fields: list[tuple[str, str]], files: list[tuple[str, str, str, bytes]]) -> tuple[bytes, str]:
    boundary = f"----BalerTwineCF{uuid.uuid4().hex}"
    chunks: list[bytes] = []
    for name, val in fields:
        chunks.append(f"--{boundary}\r\n".encode())
        chunks.append(f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode())
        chunks.append(val.encode("utf-8"))
        chunks.append(b"\r\n")
    for name, filename, content_type, data in files:
        chunks.append(f"--{boundary}\r\n".encode())
        chunks.append(f'Content-Disposition: form-data; name="{name}"; filename="{filename}"\r\n'.encode())
        chunks.append(f"Content-Type: {content_type}\r\n\r\n".encode())
        chunks.append(data)
        chunks.append(b"\r\n")
    chunks.append(f"--{boundary}--\r\n".encode())
    return b"".join(chunks), f"multipart/form-data; boundary={boundary}"


def _git_meta() -> tuple[str, str]:
    try:
        sha = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=str(SITE_DIR), text=True).strip()
        msg = subprocess.check_output(["git", "log", "-1", "--pretty=%s"], cwd=str(SITE_DIR), text=True).strip()
        return sha, msg
    except Exception:
        return "", "Baler Twine automated deploy"


REQUIRED_DEPLOY_FILES = (
    "index.html",
    "login.html",
    "styles.css",
    "modern-prairie.css",
    "app.js",
    "modern-prairie.js",
    "lib/baler-ai.js",
    "lib/economics.js",
    "lib/market-adapters.js",
    "google0f2696c92750283a.html",
    "wrangler.toml",
    "data/editions.json",
    "data/rag_index.json",
    "data/history/statcan_5yr_prices.json",
    "data/history/statcan_fipi_sk.json",
    "data/sk_crop_protection_pests.json",
    "data/sk_input_benchmarks.json",
    "data/sk_crop_protection_catalog.json",
    "data/sk_extended_crop_protection.json",
    "data/saskseed_2026_varieties.json",
    "data/sk_extended_seed_varieties.json",
    "data/sk_recropping_restrictions.json",
    "assets/js/crop_units.js",
    "assets/js/equipment_npv.js",
    "assets/js/cab_pwa.js",
    "functions/lib/ai-tools.js",
    "src/economics/livestock/index.js",
    "src/economics/grain-marketing/index.js",
    "src/economics/harvest/index.js",
    "src/economics/brrm/index.js",
    "src/economics/land/index.js",
    "src/economics/tax/index.js",
    "manifest.webmanifest",
    "sw.js",
    "migrations/002_customer_agro_climate.sql",
)

REQUIRED_API_ROUTES = (
    "/api/admin",
    "/api/agro-climate",
    "/api/ai-chat",
    "/api/directory",
    "/api/farm-archive",
    "/api/farms",
    "/api/feedback",
    "/api/google-auth",
    "/api/inputs",
    "/api/login",
    "/api/logout",
    "/api/ocr-extract",
    "/api/pests",
    "/api/session",
    "/api/stripe-checkout",
    "/api/stripe-portal",
    "/api/stripe-webhook",
    "/api/subscribe",
    "/api/subscriptions",
    "/api/track",
    "/api/unsubscribe",
)


def _pre_deploy_safety_gate(worker_js: str) -> None:
    """Block deployment if any V4.0 file, API route, binding, UI guard, or archived edition is missing/corrupted."""
    errors: list[str] = []

    for rel in REQUIRED_DEPLOY_FILES:
        p = SITE_DIR / rel
        if not p.is_file() or p.stat().st_size == 0:
            errors.append(f"Missing or empty required file: {rel}")

    for route in REQUIRED_API_ROUTES:
        if f'"{route}"' not in worker_js:
            errors.append(f"Compiled _worker.js missing required API route: {route}")

    wrangler_path = SITE_DIR / "wrangler.toml"
    if wrangler_path.is_file():
        wtxt = wrangler_path.read_text(encoding="utf-8", errors="ignore")
        if 'binding = "AI"' not in wtxt:
            errors.append("wrangler.toml missing Workers AI binding ('binding = \"AI\"')")
        if "SUBSCRIBERS_KV" not in wtxt:
            errors.append("wrangler.toml missing SUBSCRIBERS_KV binding")

    baler_js = SITE_DIR / "lib" / "baler-ai.js"
    if baler_js.is_file():
        btxt = baler_js.read_text(encoding="utf-8", errors="ignore")
        if "const SUBSCRIPTION_TIERS_ENABLED = false;" not in btxt:
            errors.append("lib/baler-ai.js missing 'const SUBSCRIPTION_TIERS_ENABLED = false;' guard")
        if "bai-vref-sup" not in btxt:
            errors.append("lib/baler-ai.js missing superscript Vancouver citation markup ('bai-vref-sup')")

    mp_js = SITE_DIR / "modern-prairie.js"
    if mp_js.is_file():
        mptxt = mp_js.read_text(encoding="utf-8", errors="ignore")
        if "bt-cab-theme-btn" not in mptxt:
            errors.append("modern-prairie.js missing Night Cab Dark Mode toggle ('bt-cab-theme-btn')")

    idx_html = SITE_DIR / "index.html"
    if idx_html.is_file():
        itxt = idx_html.read_text(encoding="utf-8", errors="ignore")
        if "bai-notif-drawer" not in itxt:
            errors.append("index.html missing Notification Centre ('bai-notif-drawer')")
        if "bai-global-legal-disclaimer" not in itxt:
            errors.append("index.html missing global footer disclaimer ('bai-global-legal-disclaimer')")
        if "livestock-intelligence" not in itxt:
            errors.append("index.html missing #livestock-intelligence view")

    ed_path = SITE_DIR / "data" / "editions.json"
    if ed_path.is_file():
        try:
            editions = json.loads(ed_path.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"Invalid JSON in data/editions.json: {exc}")
            editions = None
        if not isinstance(editions, list) or len(editions) == 0:
            errors.append("data/editions.json must be a non-empty JSON array")
        else:
            try:
                proc = subprocess.run(
                    ["git", "show", "HEAD:data/editions.json"],
                    cwd=str(SITE_DIR),
                    capture_output=True,
                    text=True,
                    check=False,
                )
                if proc.returncode == 0 and proc.stdout.strip():
                    head_editions = json.loads(proc.stdout)
                    if isinstance(head_editions, list) and head_editions:
                        same_issue_update = editions[1:] == head_editions[1:]
                        new_issue_prepend = editions[1:] == head_editions
                        if len(editions) < len(head_editions) or not (same_issue_update or new_issue_prepend):
                            errors.append(
                                "Archived editions (index 1+) in data/editions.json were modified or dropped vs HEAD."
                            )
            except Exception:
                pass

    if errors:
        raise RuntimeError("PRE-DEPLOY GATE BLOCKED:\n  - " + "\n  - ".join(errors))


def deploy() -> dict:
    token = (os.environ.get("BALERTWINE_CF_API_TOKEN") or os.environ.get("CLOUDFLARE_API_TOKEN") or "").strip()
    if not token:
        raise RuntimeError("BALERTWINE_CF_API_TOKEN / CLOUDFLARE_API_TOKEN is not set.")

    worker_js = _build_worker_js()
    _pre_deploy_safety_gate(worker_js)

    # 1. Mint short-lived asset upload JWT
    tok_res = _api_json(f"{API_BASE}/accounts/{ACCOUNT_ID}/pages/projects/{PROJECT_NAME}/upload-token", token)
    jwt = (tok_res.get("result") or {}).get("jwt")
    if not jwt:
        raise RuntimeError(f"Failed to get upload JWT: {tok_res}")

    # 2. Collect and hash all web assets
    assets = _collect_assets()
    manifest: dict[str, str] = {}
    by_hash: dict[str, dict] = {}
    for url_path, fpath in assets:
        raw = fpath.read_bytes()
        b64 = base64.b64encode(raw).decode("ascii")
        ext = fpath.suffix.lstrip(".").lower()
        h = hashlib.sha256((b64 + ext).encode("utf-8")).hexdigest()[:32]
        manifest[url_path] = h
        by_hash[h] = {
            "key": h,
            "value": b64,
            "metadata": {"contentType": _mime_for(fpath)},
            "base64": True,
            "_size": len(raw),
        }

    all_hashes = list(by_hash.keys())

    # 3. Check missing hashes
    miss_res = _api_json(f"{API_BASE}/pages/assets/check-missing", jwt, method="POST", payload={"hashes": all_hashes})
    missing = miss_res.get("result") or []
    print(f"Prepared {len(manifest)} files ({len(all_hashes)} unique hashes); uploading {len(missing)} new/changed assets...")

    # 4. Upload missing assets in safe batches (<= 15 MiB / 40 files per batch)
    batch: list[dict] = []
    batch_bytes = 0
    uploaded = 0
    for h in missing:
        item = by_hash[h]
        sz = item["_size"]
        if batch and (len(batch) >= 40 or batch_bytes + sz > 15 * 1024 * 1024):
            _api_json(f"{API_BASE}/pages/assets/upload", jwt, method="POST", payload=batch)
            uploaded += len(batch)
            batch = []
            batch_bytes = 0
        batch.append({k: v for k, v in item.items() if k != "_size"})
        batch_bytes += sz
    if batch:
        _api_json(f"{API_BASE}/pages/assets/upload", jwt, method="POST", payload=batch)
        uploaded += len(batch)

    # 5. Upsert hashes
    _api_json(f"{API_BASE}/pages/assets/upsert-hashes", jwt, method="POST", payload={"hashes": all_hashes})
    print(f"Uploaded {uploaded} assets and upserted {len(all_hashes)} hashes.")

    # 6. Create deployment with manifest + _headers + compiled _worker.js
    sha, msg = _git_meta()
    fields = [
        ("manifest", json.dumps(manifest)),
        ("branch", "main"),
        ("commit_dirty", "true"),
        ("commit_message", msg or "Baler Twine deploy"),
    ]
    if sha:
        fields.append(("commit_hash", sha))

    files: list[tuple[str, str, str, bytes]] = [
        ("_worker.js", "_worker.js", "application/javascript+module", worker_js.encode("utf-8")),
    ]
    headers_file = SITE_DIR / "_headers"
    if headers_file.is_file():
        files.append(("_headers", "_headers", "text/plain", headers_file.read_bytes()))

    body_bytes, content_type = _encode_multipart(fields, files)
    req = urllib.request.Request(
        f"{API_BASE}/accounts/{ACCOUNT_ID}/pages/projects/{PROJECT_NAME}/deployments",
        data=body_bytes,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": content_type,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            dep = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Deployment failed HTTP {e.code}: {err_body[:800]}") from e

    res = dep.get("result") or {}
    print(
        f"DEPLOYED SUCCESSFULLY: id={res.get('id')} env={res.get('environment')} "
        f"uses_functions={res.get('uses_functions')} status={(res.get('latest_stage') or {}).get('status')} -> https://balertwine.ca/"
    )
    return res


def main() -> int:
    import argparse

    parser = argparse.ArgumentParser(description="Deploy Baler Twine to Cloudflare Pages and back up to Google Drive.")
    parser.add_argument("--skip-backup", action="store_true", help="Skip post-deploy Google Drive backup")
    parser.add_argument("--check-only", action="store_true", help="Run _worker.js syntax check and V4.0 pre-deploy safety gate without deploying")
    args = parser.parse_args()

    if args.check_only:
        worker_js = _build_worker_js()
        _pre_deploy_safety_gate(worker_js)
        print(
            f"PRE-DEPLOY GATE PASSED: {len(REQUIRED_DEPLOY_FILES)} required files, "
            f"{len(REQUIRED_API_ROUTES)} API routes, bindings, V4.0 guards, and immutable editions archive verified."
        )
        return 0

    deploy()

    if not args.skip_backup:
        backup_script = SITE_DIR / "scripts" / "backup_site.py"
        if backup_script.is_file():
            try:
                subprocess.run([sys.executable, str(backup_script)], cwd=str(SITE_DIR), check=False)
            except Exception as exc:
                print(f"Warning: post-deploy Drive backup skipped ({exc})", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
