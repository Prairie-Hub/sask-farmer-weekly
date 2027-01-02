#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""
One-command Disaster Recovery & Failover Restore utility for Baler Twine (https://balertwine.ca/).

Capabilities:
  1. --rollback-cloudflare
       Instantly rolls back Cloudflare Pages project 'baler-twine' to the most recent
       known-good production deployment (restores https://balertwine.ca/ in ~5 seconds).
  2. --from-archive <baler-twine-*.tar.gz>
       Extracts a full Google Drive backup archive, validates editions/HTML, and redeploys
       the entire site + all Cloudflare Pages Functions directly to https://balertwine.ca/.
  3. --restore-kv <subscribers-kv-*.json>
       Bulk-restores all subscriber accounts (sub:*) and daily analytics (beh:day:*)
       back into Cloudflare KV namespace SUBSCRIBERS_KV.
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.error
import urllib.request

ACCOUNT_ID = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "1531dcf1c195a26c83d17c9af3df847f")
PROJECT_NAME = os.environ.get("CLOUDFLARE_PAGES_PROJECT", "baler-twine")
NAMESPACE_ID = os.environ.get("CLOUDFLARE_KV_NAMESPACE_ID", "6206e6054a8148fb9d2813e8cde91182")
CF_API_BASE = "https://api.cloudflare.com/client/v4"


def _cf_api(path: str, token: str, method: str = "GET", payload: object | None = None) -> dict:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"Authorization": f"Bearer {token}"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(f"{CF_API_BASE}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Cloudflare HTTP {exc.code} {path}: {body[:500]}") from exc


def rollback_cloudflare(deployment_id: str | None = None) -> None:
    token = (os.environ.get("BALERTWINE_CF_API_TOKEN") or os.environ.get("CLOUDFLARE_API_TOKEN") or "").strip()
    if not token:
        raise RuntimeError("BALERTWINE_CF_API_TOKEN / CLOUDFLARE_API_TOKEN is required.")
    target_id = deployment_id
    if not target_id:
        deps = _cf_api(f"/accounts/{ACCOUNT_ID}/pages/projects/{PROJECT_NAME}/deployments?per_page=15", token).get("result") or []
        prod_good = [
            d for d in deps
            if d.get("environment") == "production" and (d.get("latest_stage") or {}).get("status") == "success"
        ]
        if not prod_good:
            raise RuntimeError("No verified green production deployment found to roll back to.")
        # Pick previous good deployment if latest is already good, else pick latest good
        latest_prod = next((d for d in deps if d.get("environment") == "production"), None)
        if latest_prod and latest_prod["id"] == prod_good[0]["id"] and len(prod_good) > 1:
            target_id = prod_good[1]["id"]
        else:
            target_id = prod_good[0]["id"]

    res = _cf_api(
        f"/accounts/{ACCOUNT_ID}/pages/projects/{PROJECT_NAME}/deployments/{target_id}/rollback",
        token,
        method="POST",
        payload={},
    )
    print(f"CLOUDFLARE ROLLBACK COMPLETE: active deployment -> {target_id} (success={res.get('success')})")


def _safe_extract_tar(tf: tarfile.TarFile, dest_dir: Path) -> None:
    """Safely extract tar archive rejecting path traversal, absolute paths, symlinks, hardlinks, and device nodes."""
    dest_root = dest_dir.resolve()
    safe_members: list[tarfile.TarInfo] = []
    for member in tf.getmembers():
        if member.issym() or member.islnk() or member.isdev() or member.ischr() or member.isblk() or member.isfifo():
            raise RuntimeError(f"Refusing unsafe tar entry (link/device): {member.name}")
        raw_name = member.name
        if raw_name.startswith("/") or "\\" in raw_name:
            raise RuntimeError(f"Refusing absolute/backslash tar entry: {raw_name}")
        parts = Path(raw_name).parts
        if ".." in parts:
            raise RuntimeError(f"Refusing path-traversal tar entry: {raw_name}")
        resolved = (dest_root / raw_name).resolve()
        try:
            resolved.relative_to(dest_root)
        except ValueError as exc:
            raise RuntimeError(f"Refusing escaping tar entry: {raw_name}") from exc
        safe_members.append(member)
    for member in safe_members:
        tf.extract(member, path=dest_root)


def restore_from_archive(archive_path: Path, *, skip_validate: bool = False) -> None:
    if not archive_path.is_file():
        raise FileNotFoundError(f"Archive not found: {archive_path}")
    tmp_dir = Path(tempfile.mkdtemp(prefix="bt_restore_"))
    try:
        with tarfile.open(archive_path, "r:gz") as tf:
            _safe_extract_tar(tf, tmp_dir)
        if not skip_validate:
            val_script = tmp_dir / "scripts" / "publish_edition.py"
            if val_script.is_file():
                subprocess.run([sys.executable, str(val_script), "--validate", "--offline"], cwd=str(tmp_dir), check=True)
        deploy_script = tmp_dir / "scripts" / "deploy_cloudflare.py"
        if not deploy_script.is_file():
            raise RuntimeError("Archive does not contain scripts/deploy_cloudflare.py")
        # Pass --skip-backup so restoring from a backup does not overwrite the Google Drive backup vault
        subprocess.run([sys.executable, str(deploy_script), "--skip-backup"], cwd=str(tmp_dir), check=True)
        print(f"SITE RESTORED & DEPLOYED LIVE from {archive_path.name} -> https://balertwine.ca/")
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def restore_kv(kv_json_path: Path, *, dry_run: bool = False) -> None:
    token = (os.environ.get("BALERTWINE_CF_API_TOKEN") or os.environ.get("CLOUDFLARE_API_TOKEN") or "").strip()
    if not token and not dry_run:
        raise RuntimeError("BALERTWINE_CF_API_TOKEN / CLOUDFLARE_API_TOKEN is required to restore KV.")
    payload = json.loads(kv_json_path.read_text(encoding="utf-8"))
    records = payload.get("records") or {}
    if not isinstance(records, dict) or not records:
        print("No KV records found in backup file.")
        return

    bulk_items = [
        {"key": str(k), "value": json.dumps(v, ensure_ascii=False)}
        for k, v in records.items()
    ]
    if dry_run:
        print(f"[DRY RUN] Would restore {len(bulk_items)} KV records into namespace {NAMESPACE_ID}.")
        return

    for i in range(0, len(bulk_items), 500):
        batch = bulk_items[i : i + 500]
        _cf_api(
            f"/accounts/{ACCOUNT_ID}/storage/kv/namespaces/{NAMESPACE_ID}/bulk",
            token,
            method="PUT",
            payload=batch,
        )
    print(f"KV RESTORE COMPLETE: restored {len(bulk_items)} records into SUBSCRIBERS_KV ({NAMESPACE_ID}).")


def main() -> int:
    parser = argparse.ArgumentParser(description="Restore Baler Twine site and/or Cloudflare KV from Google Drive backups.")
    parser.add_argument("--rollback-cloudflare", action="store_true", help="Instant rollback to last known-good Cloudflare Pages build")
    parser.add_argument("--deployment-id", help="Optional explicit Cloudflare deployment ID for --rollback-cloudflare")
    parser.add_argument("--from-archive", type=Path, help="Path to baler-twine-*.tar.gz archive to redeploy to Cloudflare Pages")
    parser.add_argument("--restore-kv", type=Path, help="Path to subscribers-kv-*.json backup to bulk-restore into Cloudflare KV")
    parser.add_argument("--dry-run", action="store_true", help="Preview KV restore without writing")
    parser.add_argument("--skip-validate", action="store_true", help="Skip offline validation before archive redeploy")
    args = parser.parse_args()

    if not (args.rollback_cloudflare or args.from_archive or args.restore_kv):
        parser.print_help()
        return 1

    if args.rollback_cloudflare:
        rollback_cloudflare(args.deployment_id)
    if args.from_archive:
        restore_from_archive(args.from_archive, skip_validate=args.skip_validate)
    if args.restore_kv:
        restore_kv(args.restore_kv, dry_run=args.dry_run)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
