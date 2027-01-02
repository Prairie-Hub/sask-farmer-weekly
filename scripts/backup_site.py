#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""
Automated Google Drive backup & Cloudflare Pages uptime/failover guard for Baler Twine.

Default Google Drive backup folder:
  G:\\My Drive\\My Stuff\\Projects\\Bailertwine\\Website backup\\Live_Rolling  (Drive Folder ID: 14aQ1OkHNJlFNa_a_Rna3ACzFz5Kg8MJ-)

Uploads:
  1. 01_Latest_Live_Snapshot/  (updated in-place — stable IDs, zero duplicates)
     - baler-twine-full-site-latest.tar.gz   (full site, assets, data, functions, scripts)
     - editions-latest.json                  (all published + archived weekly editions)
     - bale_twine-latest.db                  (safe hot SQLite snapshot)
     - subscribers-kv-latest.json            (full Cloudflare KV dump: sub:* + beh:day:*)
     - subscribers-latest.csv                (spreadsheet-ready subscriber roster)
     - BACKUP_MANIFEST_LATEST.json           (checksums, git SHA, live deployment, counts)
     - DISASTER_RECOVERY_RUNBOOK.md          (step-by-step <60s recovery instructions)
  2. 02_Daily_Archives/        (rolling timestamped immutable archives)
     - baler-twine-YYYY-MM-DD-HHMM.tar.gz
     - kv-backup-YYYY-MM-DD-HHMM.json
  3. 03_Disaster_Recovery/     (self-contained recovery & rollback script)
     - restore_balertwine.py
"""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.error
import urllib.request

SITE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SITE_DIR / "scripts"))
from fetch_subscribers import export_csv, fetch_prefix_kv_map  # noqa: E402

DEFAULT_DRIVE_FOLDER_ID = os.environ.get("BALERTWINE_DRIVE_FOLDER_ID", "14aQ1OkHNJlFNa_a_Rna3ACzFz5Kg8MJ-")
VERSIONED_BACKUP_ROOT_ID = os.environ.get("BALERTWINE_VERSIONED_BACKUP_FOLDER_ID", "13QKKnFAe4RjUfPeVGxxA3mZC9_YHcsjN")
ACCOUNT_ID = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "1531dcf1c195a26c83d17c9af3df847f")
PROJECT_NAME = os.environ.get("CLOUDFLARE_PAGES_PROJECT", "baler-twine")
CF_API_BASE = "https://api.cloudflare.com/client/v4"

EXCLUDE_TOP = {".git", ".wrangler", "__pycache__", "node_modules", "Admin monthly report", "temp"}
EXCLUDE_SUFFIXES = {".pyc", ".pyo", ".db-wal", ".db-shm"}

RUNBOOK_MD = """# Baler Twine — Disaster Recovery & Failover Runbook

**Primary Production Domain:** https://balertwine.ca/  
**Cloudflare Pages Project:** `baler-twine` (Account `1531dcf1c195a26c83d17c9af3df847f`)  
**Cloudflare KV Namespace (`SUBSCRIBERS_KV`):** `6206e6054a8148fb9d2813e8cde91182`  
**Default Off-Cloud Backup Folder:** `G:\\My Drive\\My Stuff\\Projects\\Bailertwine\\Website backup\\Live_Rolling`  
**Independent Git Source Mirror:** `Prairie-Hub/sask-farmer-weekly` (`main` branch)

---

## Scenario A: Live Site Broke After a Recent Deploy (Instant 5-Second Rollback)
Roll `https://balertwine.ca/` immediately back to the most recent verified green deployment on Cloudflare Pages:

```bash
python3 scripts/restore_balertwine.py --rollback-cloudflare
```

## Scenario B: Full Site Redeploy From Google Drive Backup (<60 Seconds)
If the repo or Cloudflare build was corrupted or wiped, grab `baler-twine-full-site-latest.tar.gz` (or any snapshot in `02_Daily_Archives/`) and `03_Disaster_Recovery/restore_balertwine.py` from `G:\\My Drive\\My Stuff\\Projects\\Bailertwine\\Website backup\\Live_Rolling`:

```bash
export CLOUDFLARE_API_TOKEN="<your-cloudflare-api-token>"
python3 restore_balertwine.py --from-archive baler-twine-full-site-latest.tar.gz
```

This validates `data/editions.json`, verifies static HTML integrity, and redeploys the entire website plus all Cloudflare Pages Functions (`/api/google-auth`, `/api/login`, `/api/subscribe`, `/api/unsubscribe`, `/api/track`, `_middleware.js`) directly to https://balertwine.ca/.

## Scenario C: Restore Subscriber Accounts & Analytics Into Cloudflare KV
If Cloudflare KV data was ever accidentally cleared:

```bash
export CLOUDFLARE_API_TOKEN="<your-cloudflare-api-token>"
python3 restore_balertwine.py --restore-kv subscribers-kv-latest.json
```

## Automated Backup Cadence
- Every scheduled Baler Twine update automatically runs `python3 scripts/backup_site.py`, updating `01_Latest_Live_Snapshot/` in place and writing a timestamped immutable snapshot into `02_Daily_Archives/`.
- Google Drive for Desktop automatically mirrors `G:\\My Drive\\My Stuff\\Projects\\Bailertwine\\Website backup\\Live_Rolling` locally onto your Windows PC as an offline copy.
"""


def _gdrive_bin() -> str:
    direct = shutil.which("gdrive")
    if direct:
        return direct
    fallback = Path("/opt/antigravity/plugins/gdrive/skills/gdrive/scripts/gdrive")
    if fallback.is_file():
        return str(fallback)
    raise RuntimeError("gdrive CLI not found on PATH or /opt/antigravity/plugins/gdrive.")


_TRANSIENT_DRIVE_MARKERS = (
    "RATE_LIMIT_EXCEEDED",
    "rateLimitExceeded",
    "userRateLimitExceeded",
    "429",
    "503",
    "backendError",
    "internalError",
)
_RETRY_BACKOFFS = (5, 12, 20, 35, 50)


def _run_gdrive(args: list[str], *, check: bool = True, max_retries: int = 6) -> str:
    cmd = [_gdrive_bin(), *args]
    last_proc: subprocess.CompletedProcess[str] | None = None
    for attempt in range(max(1, max_retries)):
        proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
        last_proc = proc
        if proc.returncode == 0:
            return proc.stdout
        combined = f"{proc.stderr}\n{proc.stdout}"
        is_transient = any(marker in combined for marker in _TRANSIENT_DRIVE_MARKERS)
        if not is_transient or attempt >= max_retries - 1:
            break
        wait_s = _RETRY_BACKOFFS[min(attempt, len(_RETRY_BACKOFFS) - 1)]
        print(
            f"Transient Google Drive error on `gdrive {' '.join(args[:2])}` — retrying in {wait_s}s "
            f"(attempt {attempt + 2}/{max_retries})...",
            file=sys.stderr,
        )
        time.sleep(wait_s)
    assert last_proc is not None
    if check and last_proc.returncode != 0:
        raise RuntimeError(
            f"gdrive {' '.join(args)} failed ({last_proc.returncode}): "
            f"{last_proc.stderr.strip() or last_proc.stdout.strip()}"
        )
    return last_proc.stdout


def _list_drive_children(folder_id: str) -> dict[str, dict]:
    """Return {name: {id, name, type}} for immediate children of a Drive folder."""
    out = _run_gdrive(["readonly", "ls", folder_id, "--json"])
    items = json.loads(out) if out.strip() else []
    if isinstance(items, dict):
        items = items.get("files") or items.get("items") or []
    result: dict[str, dict] = {}
    for it in items:
        name = it.get("name")
        fid = it.get("id")
        if name and fid and name not in result:
            result[name] = {
                "id": fid,
                "name": name,
                "mimeType": it.get("mimeType") or it.get("type") or "",
            }
    return result


def _ensure_subfolder(parent_id: str, folder_name: str, existing: dict[str, dict] | None = None) -> str:
    children = existing if existing is not None else _list_drive_children(parent_id)
    if folder_name in children and "folder" in children[folder_name]["mimeType"]:
        return children[folder_name]["id"]
    out = _run_gdrive(["mutate", "mkdir", folder_name, "--parent", parent_id, "--json"])
    try:
        parsed = json.loads(out)
        if isinstance(parsed, dict) and parsed.get("id"):
            return str(parsed["id"])
    except json.JSONDecodeError:
        pass
    refreshed = _list_drive_children(parent_id)
    if folder_name not in refreshed:
        raise RuntimeError(f"Failed to locate newly created folder '{folder_name}' under {parent_id}")
    return refreshed[folder_name]["id"]


def _upsert_drive_file(local_path: Path, parent_id: str, existing: dict[str, dict], target_name: str | None = None) -> str:
    """Update existing Drive file in-place if present, else upload a new file."""
    name = target_name or local_path.name
    upload_path = local_path
    tmp_dir: Path | None = None
    if name != local_path.name:
        tmp_dir = Path(tempfile.mkdtemp(prefix="bt_up_"))
        upload_path = tmp_dir / name
        shutil.copy2(local_path, upload_path)
    try:
        if name in existing:
            fid = existing[name]["id"]
            _run_gdrive(["mutate", "update", fid, str(upload_path)])
            return fid
        out = _run_gdrive(["mutate", "upload", str(upload_path), "--parent", parent_id, "--json"])
        try:
            parsed = json.loads(out)
            if isinstance(parsed, dict) and parsed.get("id"):
                return str(parsed["id"])
        except json.JSONDecodeError:
            pass
        refreshed = _list_drive_children(parent_id)
        return refreshed.get(name, {}).get("id", "")
    finally:
        if tmp_dir:
            shutil.rmtree(tmp_dir, ignore_errors=True)


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _hot_copy_sqlite(src_db: Path, dst_db: Path) -> dict[str, int]:
    """Create a transactionally consistent SQLite hot backup and return table row counts."""
    dst_db.parent.mkdir(parents=True, exist_ok=True)
    src = sqlite3.connect(str(src_db))
    dst = sqlite3.connect(str(dst_db))
    try:
        src.backup(dst)
        dst.commit()
        cur = dst.cursor()
        tables = [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")]
        counts = {t: int(cur.execute(f"SELECT COUNT(*) FROM \"{t}\"").fetchone()[0]) for t in sorted(tables)}
        return counts
    finally:
        dst.close()
        src.close()


def _build_site_tarball(out_tar: Path, clean_db_path: Path | None) -> int:
    """Create a complete, self-contained compressed website archive."""
    file_count = 0
    with tarfile.open(out_tar, "w:gz", compresslevel=6) as tf:
        for root, dirs, files in os.walk(SITE_DIR):
            rel_root = Path(root).relative_to(SITE_DIR)
            # Prune excluded directories
            dirs[:] = sorted(
                d for d in dirs
                if not (rel_root == Path(".") and d in EXCLUDE_TOP)
                and d not in {"__pycache__", ".git", ".wrangler"}
            )
            for fname in sorted(files):
                fpath = Path(root) / fname
                if fpath.suffix.lower() in EXCLUDE_SUFFIXES or fname.startswith(".DS_Store"):
                    continue
                rel_posix = fpath.relative_to(SITE_DIR).as_posix()
                if rel_posix == "data/bale_twine.db" and clean_db_path and clean_db_path.is_file():
                    tf.add(clean_db_path, arcname=rel_posix)
                else:
                    tf.add(fpath, arcname=rel_posix)
                file_count += 1
    return file_count


def check_cloudflare_health(auto_rollback: bool = False) -> dict:
    """Check Cloudflare Pages production deployment + custom domain status for https://balertwine.ca/."""
    import time

    token = (os.environ.get("BALERTWINE_CF_API_TOKEN") or os.environ.get("CLOUDFLARE_API_TOKEN") or "").strip()
    if not token:
        return {"checked": False, "reason": "BALERTWINE_CF_API_TOKEN / CLOUDFLARE_API_TOKEN not set"}

    def cf_get(path: str) -> dict:
        req = urllib.request.Request(
            f"{CF_API_BASE}{path}",
            headers={"Authorization": f"Bearer {token}"},
        )
        with urllib.request.urlopen(req, timeout=25) as r:
            return json.loads(r.read().decode("utf-8"))

    health: dict = {"checked": True, "healthy": False}
    in_progress_states = ("active", "queued", "idle")
    terminal_fail_states = ("failure", "canceled")
    try:
        elapsed = 0.0
        max_wait = 30.0
        delay = 3.0
        latest = None
        last_good = None
        latest_status = None
        while True:
            deps = cf_get(f"/accounts/{ACCOUNT_ID}/pages/projects/{PROJECT_NAME}/deployments?per_page=10").get("result") or []
            prod_deps = [d for d in deps if d.get("environment") == "production"]
            latest = prod_deps[0] if prod_deps else None
            last_good = next(
                (d for d in prod_deps if (d.get("latest_stage") or {}).get("status") == "success"),
                None,
            )
            latest_status = ((latest or {}).get("latest_stage") or {}).get("status")
            if latest_status not in in_progress_states or elapsed >= max_wait:
                break
            sleep_for = min(delay, max_wait - elapsed)
            if sleep_for <= 0:
                break
            time.sleep(sleep_for)
            elapsed += sleep_for
            delay = min(delay * 1.5, 8.0)

        doms = cf_get(f"/accounts/{ACCOUNT_ID}/pages/projects/{PROJECT_NAME}/domains").get("result") or []
        ca_dom = next((d for d in doms if d.get("name") == "balertwine.ca"), None)
        domain_status = (ca_dom or {}).get("status")
        health.update(
            {
                "latestDeploymentId": (latest or {}).get("id"),
                "latestStatus": latest_status,
                "latestCreatedOn": (latest or {}).get("created_on"),
                "usesFunctions": (latest or {}).get("uses_functions"),
                "lastGoodDeploymentId": (last_good or {}).get("id"),
                "domain": "balertwine.ca",
                "domainStatus": domain_status,
                "healthy": latest_status == "success" and domain_status == "active",
            }
        )

        # NEVER auto-rollback while a deployment is queued/active/idle; only on terminal failure/canceled
        if (
            auto_rollback
            and latest_status in terminal_fail_states
            and last_good
            and last_good.get("id") != (latest or {}).get("id")
        ):
            rb_req = urllib.request.Request(
                f"{CF_API_BASE}/accounts/{ACCOUNT_ID}/pages/projects/{PROJECT_NAME}/deployments/{last_good['id']}/rollback",
                data=b"{}",
                headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(rb_req, timeout=30) as r:
                rb_res = json.loads(r.read().decode("utf-8"))
            health["autoRollbackTriggered"] = True
            health["autoRollbackResult"] = bool(rb_res.get("success"))
    except Exception as exc:
        health["error"] = str(exc)
    return health


def _git_meta() -> dict:
    try:
        sha = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=str(SITE_DIR), text=True).strip()
        branch = subprocess.check_output(["git", "rev-parse", "--abbrev-ref", "HEAD"], cwd=str(SITE_DIR), text=True).strip()
        msg = subprocess.check_output(["git", "log", "-1", "--pretty=%s"], cwd=str(SITE_DIR), text=True).strip()
        return {"sha": sha, "branch": branch, "message": msg}
    except Exception:
        return {"sha": "", "branch": "", "message": ""}


def run_backup(
    folder_id: str,
    *,
    skip_archive: bool = False,
    auto_rollback: bool = False,
    health_only: bool = False,
    folder_label: str = "Live_Rolling",
    release_version: str = "",
) -> dict:
    cf_health = check_cloudflare_health(auto_rollback=auto_rollback)
    if health_only:
        print(json.dumps(cf_health, indent=2))
        return cf_health

    now = datetime.now(timezone.utc)
    stamp = now.strftime("%Y-%m-%d-%H%M")
    tmp_dir = Path(tempfile.mkdtemp(prefix="bt_backup_"))

    try:
        # 1. Hot-backup SQLite DB
        src_db = SITE_DIR / "data" / "bale_twine.db"
        clean_db = tmp_dir / "bale_twine-latest.db"
        db_counts = _hot_copy_sqlite(src_db, clean_db) if src_db.is_file() else {}

        # 2. Export full Cloudflare KV (all sub:* + beh:day:*)
        kv_records: dict[str, dict] = {}
        kv_error = None
        try:
            kv_records = fetch_prefix_kv_map("")
        except Exception as exc:
            kv_error = str(exc)

        subs_list = [v for k, v in sorted(kv_records.items()) if k.startswith("sub:")]
        active_subs = [s for s in subs_list if s.get("status") == "active"]
        beh_days = [v for k, v in sorted(kv_records.items()) if k.startswith("beh:day:")]

        kv_json_path = tmp_dir / "subscribers-kv-latest.json"
        kv_payload = {
            "exportedAt": now.isoformat(),
            "namespaceId": os.environ.get("CLOUDFLARE_KV_NAMESPACE_ID", "6206e6054a8148fb9d2813e8cde91182"),
            "totalKeys": len(kv_records),
            "subscriberCount": len(subs_list),
            "activeSubscriberCount": len(active_subs),
            "behaviorDayCount": len(beh_days),
            "error": kv_error,
            "records": kv_records,
        }
        kv_json_path.write_text(json.dumps(kv_payload, indent=2, ensure_ascii=False), encoding="utf-8")

        csv_path = tmp_dir / "subscribers-latest.csv"
        export_csv(subs_list, csv_path)

        # 3. Build full website .tar.gz
        tar_path = tmp_dir / "baler-twine-full-site-latest.tar.gz"
        archived_files = _build_site_tarball(tar_path, clean_db if clean_db.is_file() else None)

        # 4. Copy editions.json and write runbook + manifest
        editions_src = SITE_DIR / "data" / "editions.json"
        editions_copy = tmp_dir / "editions-latest.json"
        shutil.copy2(editions_src, editions_copy)
        editions_data = json.loads(editions_src.read_text(encoding="utf-8"))
        latest_meta = (editions_data[0].get("meta") if editions_data else {}) or {}

        runbook_path = tmp_dir / "DISASTER_RECOVERY_RUNBOOK.md"
        runbook_path.write_text(RUNBOOK_MD, encoding="utf-8")

        manifest = {
            "backedUpAtUtc": now.isoformat(),
            "siteUrl": "https://balertwine.ca/",
            "driveFolder": f"G:\\My Drive\\My Stuff\\Projects\\Bailertwine\\Website backup\\{folder_label.replace('/', '\\')}",
            "driveFolderId": folder_id,
            "releaseVersion": release_version or None,
            "git": _git_meta(),
            "latestEdition": {
                "id": latest_meta.get("id"),
                "issue": latest_meta.get("issueNumber") or latest_meta.get("issue"),
                "week": latest_meta.get("weekLabel") or latest_meta.get("week"),
                "editionsCount": len(editions_data),
            },
            "cloudflareHealth": cf_health,
            "databaseRowCounts": db_counts,
            "kvBackup": {
                "totalKeys": len(kv_records),
                "subscribersTotal": len(subs_list),
                "subscribersActive": len(active_subs),
                "behaviorDays": len(beh_days),
                "error": kv_error,
            },
            "archive": {
                "fileCount": archived_files,
                "sizeBytes": tar_path.stat().st_size,
                "sha256": _sha256_file(tar_path),
            },
            "checksums": {
                "editions-latest.json": _sha256_file(editions_copy),
                "bale_twine-latest.db": _sha256_file(clean_db) if clean_db.is_file() else "",
                "subscribers-kv-latest.json": _sha256_file(kv_json_path),
            },
        }
        manifest_path = tmp_dir / "BACKUP_MANIFEST_LATEST.json"
        manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")

        # 5. Sync to Google Drive (G:\My Drive\Ruwinda\Bailertwine)
        root_children = _list_drive_children(folder_id)
        latest_folder_id = _ensure_subfolder(folder_id, "01_Latest_Live_Snapshot", root_children)
        archives_folder_id = _ensure_subfolder(folder_id, "02_Daily_Archives", root_children)
        dr_folder_id = _ensure_subfolder(folder_id, "03_Disaster_Recovery", root_children)

        latest_existing = _list_drive_children(latest_folder_id)
        uploaded_latest: dict[str, str] = {}
        for fpath in [tar_path, editions_copy, clean_db, kv_json_path, csv_path, manifest_path, runbook_path]:
            if fpath.is_file():
                uploaded_latest[fpath.name] = _upsert_drive_file(fpath, latest_folder_id, latest_existing)

        # Upload self-contained disaster recovery script
        restore_script = SITE_DIR / "scripts" / "restore_balertwine.py"
        if restore_script.is_file():
            dr_existing = _list_drive_children(dr_folder_id)
            _upsert_drive_file(restore_script, dr_folder_id, dr_existing)

        # Upload rolling timestamped archive snapshot
        uploaded_archive: dict[str, str] = {}
        if not skip_archive:
            arch_existing = _list_drive_children(archives_folder_id)
            tar_dated = f"baler-twine-{stamp}.tar.gz"
            kv_dated = f"kv-backup-{stamp}.json"
            uploaded_archive[tar_dated] = _upsert_drive_file(tar_path, archives_folder_id, arch_existing, tar_dated)
            uploaded_archive[kv_dated] = _upsert_drive_file(kv_json_path, archives_folder_id, arch_existing, kv_dated)

        summary = {
            "ok": True,
            "driveFolderUrl": f"https://drive.google.com/drive/folders/{folder_id}",
            "latestSnapshotFolderId": latest_folder_id,
            "dailyArchivesFolderId": archives_folder_id,
            "disasterRecoveryFolderId": dr_folder_id,
            "archiveSizeMB": round(tar_path.stat().st_size / (1024 * 1024), 2),
            "archivedFiles": archived_files,
            "kvKeysBackedUp": len(kv_records),
            "activeSubscribers": len(active_subs),
            "cloudflareHealthy": cf_health.get("healthy"),
            "uploadedLatest": uploaded_latest,
            "uploadedArchive": uploaded_archive,
        }
        print(
            f"DRIVE BACKUP COMPLETE -> G:\\My Drive\\My Stuff\\Projects\\Bailertwine\\Website backup\\{folder_label.replace('/', '\\')} ({folder_id}) | "
            f"archive={summary['archiveSizeMB']} MB ({archived_files} files) | "
            f"KV={len(kv_records)} keys ({len(active_subs)} active subs) | "
            f"Cloudflare live healthy={cf_health.get('healthy')}"
        )
        return summary
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def _parse_version_label(label: str) -> tuple[int, int] | None:
    """Parse V{major}.{minor} into (major, dec) where dec is 00..99 (e.g. V2.3 -> (2, 30), V2.05 -> (2, 5))."""
    m = re.match(r"^[Vv](\d+)\.(\d{1,2})$", label.strip())
    if not m:
        return None
    major = int(m.group(1))
    raw_dec = m.group(2)
    dec = int(raw_dec) * 10 if len(raw_dec) == 1 else int(raw_dec)
    return major, dec


def _compute_next_version(existing_labels: list[str], bump_mode: str = "patch") -> tuple[int, int]:
    """Compute next (major, dec) given existing version labels and bump mode (patch/minor/major)."""
    parsed = [p for lbl in existing_labels if (p := _parse_version_label(lbl)) is not None]
    if not parsed:
        return (1, 0)
    max_major, max_dec = max(parsed)
    if bump_mode == "major":
        return (max_major + 1, 0)
    if bump_mode == "minor":
        next_dec = ((max_dec // 10) + 1) * 10
        if next_dec >= 100:
            return (max_major + 1, 0)
        return (max_major, next_dec)
    # Default: patch (+0.01)
    next_dec = max_dec + 1
    if next_dec >= 100:
        return (max_major + 1, 0)
    return (max_major, next_dec)


def _resolve_versioned_folder(
    parent_id: str,
    explicit_label: str = "",
    bump_mode: str = "patch",
) -> tuple[str, str]:
    """Resolve nested Website backup/V{major}/V{major}.{minor:02d} folder (creates group & version folders if needed)."""
    root_children = _list_drive_children(parent_id)
    existing_labels: list[str] = list(root_children.keys())
    major_group_folders: dict[str, dict] = {}
    nested_children_by_group: dict[str, dict] = {}

    for name, info in root_children.items():
        if re.match(r"^[Vv](\d+)$", name.strip()) and "folder" in str(info.get("mimeType") or "").lower():
            major_group_folders[name.strip().upper()] = info
            sub = _list_drive_children(info["id"])
            nested_children_by_group[name.strip().upper()] = sub
            existing_labels.extend(sub.keys())

    if explicit_label:
        parsed = _parse_version_label(explicit_label)
        if parsed is None:
            label = explicit_label.strip()
            fid = _ensure_subfolder(parent_id, label, root_children)
            return fid, label
        major, dec = parsed
    else:
        major, dec = _compute_next_version(existing_labels, bump_mode=bump_mode)

    group_name = f"V{major}"
    label = f"V{major}.{dec:02d}"
    group_id = _ensure_subfolder(parent_id, group_name, root_children)
    group_children = nested_children_by_group.get(group_name.upper())
    if group_children is None:
        group_children = _list_drive_children(group_id)
    fid = _ensure_subfolder(group_id, label, group_children)
    return fid, f"{group_name}/{label}"


def main() -> int:
    parser = argparse.ArgumentParser(description="Back up Baler Twine site, DB, and KV to Google Drive + check live health.")
    parser.add_argument("--folder-id", default=DEFAULT_DRIVE_FOLDER_ID, help="Google Drive root backup folder ID")
    parser.add_argument("--version-bump", action="store_true", help="Create next patch V{major}.{minor+0.01} folder inside Website backup/V{major}/")
    parser.add_argument("--minor-bump", action="store_true", help="Create next minor tenth V{major}.{+0.10} folder inside Website backup/V{major}/")
    parser.add_argument("--major-bump", action="store_true", help="Create next major V{major+1}.00 folder inside Website backup/V{major+1}/ (generational leaps only)")
    parser.add_argument("--version-label", default="", help="Explicit two-decimal version folder name inside Website backup/V{major}/ (e.g. V2.30)")
    parser.add_argument("--version-root-id", default=VERSIONED_BACKUP_ROOT_ID, help="Parent Drive folder ID for versioned V{major}/V{major}.{minor:02d} backups")
    parser.add_argument("--skip-archive", action="store_true", help="Only refresh 01_Latest_Live_Snapshot (skip dated copy)")
    parser.add_argument("--health-only", action="store_true", help="Only verify Cloudflare live health")
    parser.add_argument("--auto-rollback", action="store_true", help="Automatically roll back Cloudflare Pages if latest prod deploy failed")
    args = parser.parse_args()

    target_folder_id = args.folder_id
    folder_label = "Live_Rolling"
    release_version = ""
    if args.major_bump or args.minor_bump or args.version_bump or args.version_label:
        bump_mode = "major" if args.major_bump else ("minor" if args.minor_bump else "patch")
        target_folder_id, label = _resolve_versioned_folder(
            args.version_root_id,
            explicit_label=args.version_label,
            bump_mode=bump_mode,
        )
        folder_label = label
        release_version = label.split("/")[-1]
        print(f"VERSIONED BACKUP TARGET -> Website backup/{label} ({target_folder_id})")

    run_backup(
        target_folder_id,
        skip_archive=args.skip_archive,
        auto_rollback=args.auto_rollback,
        health_only=args.health_only,
        folder_label=folder_label,
        release_version=release_version,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
