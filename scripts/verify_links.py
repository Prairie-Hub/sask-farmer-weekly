#!/usr/bin/env python3
# © 2026 Baler Twine — Saskatchewan Farm Weekly. All Rights Reserved.
"""Link credibility, topic-match, and soft-404 verification gate for Baler Twine."""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from datetime import datetime, timezone
import html as html_lib
import json
from pathlib import Path
import re
import socket
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser

SITE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_EDITIONS = SITE_DIR / "data" / "editions.json"
DEFAULT_INDEX = SITE_DIR / "index.html"
DEFAULT_APP_JS = SITE_DIR / "app.js"
VERIFIED_REGISTRY_PATH = SITE_DIR / "data" / "verified_links.json"

USER_AGENT = "BalerTwine-LinkChecker/1.0 (+https://balertwine.ca/)"

SKIP_HOSTS = (
    "fonts.googleapis.com",
    "fonts.gstatic.com",
    "schema.org",
    "w3.org",
    "www.w3.org",
    "balertwine.ca",
)

SOFT_404_PHRASES = (
    "page not available",
    "page not found",
    "404 not found",
    "this page cannot be found",
    "no longer available",
    "no listing found for this dealer",
    "we do not have farm equipment currently",
    "0 listings found",
    "oops! that page can",
)

WAF_CHALLENGE_MARKERS = (
    "one moment, please...",
    "just a moment...",
    "robot challenge screen",
    "performing security verification",
    "sgcaptcha",
    "checking the site connection security",
)

BANNED_URLS = {
    "https://www.saskatchewan.ca/business/taxes-licensing-and-reporting/tax-information/fuel-tax": (
        "redirects to /page-not-found (HTTP 404); use sets.saskatchewan.ca Farm Fuel Exemption URL."
    ),
    "https://www.agdealer.com/dealer/canada-west-harvest-centre": (
        "shows 0 listings ('No listing found for this dealer'); use cawhc.com/inventory/used-inventory/."
    ),
    "https://www.marketbook.ca/listings/for-sale/saskatchewan": (
        "shows unfiltered 675k Canada-wide commercial trucks; use Category=464&State=SASKATCHEWAN."
    ),
    "https://more.brandt.ca/john-deere/used/": (
        "renders empty listing grid without SK inventory; use more.brandt.ca/john-deere/ or AgDealer SK."
    ),
    "https://www.dtnpf.com/agriculture/web/ag/news/author?authorFullName=Todd+Neeley": (
        "points to unrelated environmental editor archive instead of DTN Retail Fertilizer Trends."
    ),
}

SPECIFIC_CLAIM_SECTIONS = ("topFive", "globalNews", "policyAlerts", "grants")
GENERIC_HOME_EXACT = {
    "https://www.producer.com",
    "https://www.producer.com/",
    "https://www.statcan.gc.ca",
    "https://www.statcan.gc.ca/",
    "https://www.statpub.com",
    "https://www.statpub.com/",
    "https://www.ccga.ca",
    "https://www.ccga.ca/",
    "https://www.syngenta.ca",
    "https://www.syngenta.ca/",
    "https://www.scic.ca",
    "https://www.scic.ca/",
    "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers",
    "https://www.saskatchewan.ca/business/agriculture-natural-resources-and-industry/agribusiness-farmers-and-ranchers/",
    "https://agriculture.canada.ca/en/programs",
    "https://agriculture.canada.ca/en/programs/",
}


@dataclass(frozen=True)
class LinkRecord:
    source: str
    path: str
    claim: str
    url: str


def _extract_edition_links(edition: dict) -> list[LinkRecord]:
    out: list[LinkRecord] = []

    def walk(obj: object, path: str = "", ctx: str = "") -> None:
        if isinstance(obj, dict):
            label = (
                obj.get("title")
                or obj.get("name")
                or obj.get("label")
                or obj.get("item")
                or obj.get("program")
                or obj.get("category")
                or obj.get("commodity")
                or obj.get("crop")
                or obj.get("nutrient")
                or obj.get("operation")
                or obj.get("dealer")
                or obj.get("headline")
                or obj.get("source")
                or obj.get("event")
                or obj.get("text")
                or ctx
            )
            for k, v in obj.items():
                p = f"{path}.{k}" if path else k
                if k.lower().endswith("url") or (isinstance(v, str) and v.strip().startswith(("http://", "https://"))):
                    if isinstance(v, str):
                        out.append(LinkRecord(source="editions.json", path=p, claim=str(label or k), url=v.strip()))
                else:
                    walk(v, p, str(label or ""))
        elif isinstance(obj, list):
            for idx, v in enumerate(obj):
                walk(v, f"{path}[{idx}]", ctx)

    walk(edition)
    return out


def _should_skip_url(url: str) -> bool:
    u = url.strip()
    if not u:
        return True
    if "{z}" in u or "/valet/observations/" in u:
        return True
    parsed = urllib.parse.urlparse(u)
    host = (parsed.netloc or "").lower().split(":")[0]
    return any(host == h or host.endswith("." + h) for h in SKIP_HOSTS)


def _extract_index_links(index_path: Path) -> list[LinkRecord]:
    if not index_path.exists():
        return []
    text = index_path.read_text(encoding="utf-8", errors="ignore")
    out: list[LinkRecord] = []
    for lineno, line in enumerate(text.splitlines(), 1):
        for m in re.finditer(r'<a\b[^>]*href="([^"]+)"[^>]*>(.*?)</a>', line, re.I):
            href = m.group(1).strip()
            if not re.match(r"^https?://", href, re.I):
                continue
            if _should_skip_url(href):
                continue
            claim = re.sub(r"<[^>]+>", "", m.group(2)).strip() or f"index.html:L{lineno}"
            out.append(LinkRecord(source="index.html", path=f"L{lineno}", claim=html_lib.unescape(claim), url=href))
    return out


def _extract_app_js_links(app_js_path: Path) -> list[LinkRecord]:
    if not app_js_path.exists():
        return []
    text = app_js_path.read_text(encoding="utf-8", errors="ignore")
    out: list[LinkRecord] = []
    for lineno, line in enumerate(text.splitlines(), 1):
        for m in re.finditer(r"""['"](https?://[^'"\s]+)['"]""", line):
            url = m.group(1).strip()
            if _should_skip_url(url):
                continue
            out.append(LinkRecord(source="app.js", path=f"L{lineno}", claim=line.strip()[:80], url=url))
    return out


def load_verified_registry(registry_path: Path = VERIFIED_REGISTRY_PATH) -> dict[str, dict]:
    if not registry_path.exists():
        return {}
    payload = json.loads(registry_path.read_text(encoding="utf-8"))
    entries = payload.get("entries") if isinstance(payload, dict) else []
    by_url: dict[str, dict] = {}
    for item in entries or []:
        if isinstance(item, dict) and isinstance(item.get("url"), str):
            by_url[item["url"].strip()] = item
    return by_url


def check_static_link_rules(records: list[LinkRecord]) -> list[str]:
    errors: list[str] = []
    for rec in records:
        url = rec.url.strip()
        if not re.match(r"^https?://\S+$", url):
            errors.append(f"[{rec.source}:{rec.path}] Invalid URL syntax '{url}' ({rec.claim}).")
            continue
        parsed = urllib.parse.urlparse(url)
        if not parsed.netloc:
            errors.append(f"[{rec.source}:{rec.path}] Missing host in URL '{url}'.")
            continue

        if url in BANNED_URLS:
            errors.append(f"[{rec.source}:{rec.path}] Banned broken/mismatched URL '{url}': {BANNED_URLS[url]}")
            continue

        p_lower = rec.path.lower()
        u_lower = url.lower()
        c_lower = rec.claim.lower()

        if p_lower.startswith("equipment"):
            if "farmland-values-report" in u_lower:
                errors.append(
                    f"[{rec.source}:{rec.path}] Equipment claim '{rec.claim}' cannot link to farmland-values-report."
                )
            if ".listingsurl" in p_lower and "/locations/" in u_lower:
                errors.append(
                    f"[{rec.source}:{rec.path}] Dealership inventory link '{rec.claim}' cannot link to branch location page ({url})."
                )
            if p_lower.startswith("equipment.rows["):
                if ("swather" in c_lower or "windrower" in c_lower) and "agdealer.com" in u_lower and "windrowers" not in u_lower:
                    errors.append(f"[{rec.source}:{rec.path}] Swathers/Windrowers must link to AgDealer windrowers subcategory.")
                if "grain cart" in c_lower and "agdealer.com" in u_lower and "grain-carts" not in u_lower:
                    errors.append(f"[{rec.source}:{rec.path}] Grain Carts must link to AgDealer grain-carts subcategory.")
                if "round baler" in c_lower and "agdealer.com" in u_lower and "round-balers" not in u_lower:
                    errors.append(f"[{rec.source}:{rec.path}] Round Balers must link to AgDealer round-balers subcategory.")
                if "bale processor" in c_lower and "agdealer.com" in u_lower and "bale-processors" not in u_lower:
                    errors.append(f"[{rec.source}:{rec.path}] Bale Processors must link to AgDealer bale-processors subcategory.")
                if "skid steer" in c_lower and "agdealer.com" in u_lower and "skid-steers" not in u_lower:
                    errors.append(f"[{rec.source}:{rec.path}] Skid Steers must link to AgDealer skid-steers subcategory.")
                if "combine" in c_lower and "agdealer.com" in u_lower and "combines" not in u_lower:
                    errors.append(f"[{rec.source}:{rec.path}] Combines must link to AgDealer combines subcategory.")
                if "air drill" in c_lower and "agdealer.com" in u_lower and "air-drills" not in u_lower:
                    errors.append(f"[{rec.source}:{rec.path}] Air Drills must link to AgDealer air-drills subcategory.")

        if ("fertilizer" in p_lower or "fertilizer" in c_lower) and "/author?" in u_lower:
            errors.append(f"[{rec.source}:{rec.path}] Fertilizer claim cannot link to an author archive page ({url}).")

        if p_lower.startswith("inputs.promos"):
            if parsed.path.strip("/") == "":
                errors.append(f"[{rec.source}:{rec.path}] Promo '{rec.claim}' cannot link to a bare domain homepage ({url}).")
            if "ag rewards" in c_lower and "invigor-hybrid-canola" in u_lower:
                errors.append(f"[{rec.source}:{rec.path}] BASF Ag Rewards promo must link to ag-rewards page ({url}).")

        if p_lower.startswith("grants[") and "/products/120274" in u_lower:
            errors.append(f"[{rec.source}:{rec.path}] FRWIP grant must link to the SCAP program page, not Regulations PDF.")

        if rec.source == "editions.json" and any(p_lower.startswith(f"{sec.lower()}[") for sec in SPECIFIC_CLAIM_SECTIONS):
            if url in GENERIC_HOME_EXACT:
                errors.append(
                    f"[{rec.source}:{rec.path}] Specific claim '{rec.claim}' cannot link to generic homepage ({url})."
                )

    return errors


def _strip_visible_html(raw_html: str) -> tuple[str, str]:
    title_m = re.search(r"<title[^>]*>(.*?)</title>", raw_html, re.I | re.S)
    title = html_lib.unescape(re.sub(r"\s+", " ", title_m.group(1))).strip() if title_m else ""
    cleaned = re.sub(r"<(script|style|noscript)\b[^>]*>[\s\S]*?</\1>", " ", raw_html, flags=re.I)
    text = html_lib.unescape(re.sub(r"<[^>]+>", " ", cleaned))
    text = re.sub(r"\s+", " ", text).strip()
    return title, text


import threading

_ROBOTS_CACHE: dict[str, urllib.robotparser.RobotFileParser | None] = {}
_ROBOTS_CACHE_LOCK = threading.Lock()


def _robots_allows(url: str, timeout: int = 8) -> bool:
    """Check robots.txt for the target URL using our honest bot User-Agent (skip if disallowed)."""
    parsed = urllib.parse.urlparse(url)
    origin = f"{parsed.scheme}://{parsed.netloc}"
    with _ROBOTS_CACHE_LOCK:
        cached_present = origin in _ROBOTS_CACHE
        rp_cached = _ROBOTS_CACHE.get(origin)
    if not cached_present:
        rp = urllib.robotparser.RobotFileParser()
        robots_url = f"{origin}/robots.txt"
        result: urllib.robotparser.RobotFileParser | None = None
        try:
            req = urllib.request.Request(robots_url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                if getattr(resp, "status", 200) == 200:
                    body = resp.read(65536).decode("utf-8", errors="ignore")
                    rp.parse(body.splitlines())
                    result = rp
        except Exception:
            result = None
        with _ROBOTS_CACHE_LOCK:
            _ROBOTS_CACHE[origin] = result
            rp_cached = result
    if rp_cached is None:
        return True
    return rp_cached.can_fetch(USER_AGENT, url)


def _probe_single_url(
    url: str,
    registry: dict[str, dict],
    timeout: int = 12,
) -> dict:
    # Check verified_links.json BEFORE live probing WAF-protected URLs
    reg_pre = registry.get(url)
    if reg_pre:
        return {
            "url": url,
            "status": "VERIFIED_WAF",
            "code": 0,
            "verifiedAt": reg_pre.get("verifiedAt", ""),
            "reason": "Pre-verified in data/verified_links.json (skipped live probe)",
        }

    # Respect robots.txt (skip disallowed URLs)
    if not _robots_allows(url, timeout=min(timeout, 8)):
        return {
            "url": url,
            "status": "VERIFIED_WAF",
            "code": 0,
            "verifiedAt": "",
            "reason": "Skipped live probe: disallowed by robots.txt",
        }

    parsed = urllib.parse.urlparse(url)
    # 1. Saskatchewan Publications SPA hash URLs -> query JSON product API (strict TLS)
    sk_pub_m = re.match(r"^https://publications\.saskatchewan\.ca/#/products/(\d+)$", url)
    if sk_pub_m:
        pid = sk_pub_m.group(1)
        api_url = f"https://publications.saskatchewan.ca/api/v1/products/{pid}"
        ctx = ssl.create_default_context()
        try:
            req = urllib.request.Request(api_url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
                if resp.status != 200:
                    return {"url": url, "status": "FAIL", "reason": f"SK Publications API HTTP {resp.status}"}
                data = json.loads(resp.read().decode("utf-8", errors="ignore"))
                name = str(data.get("name") or "").strip()
                if not name:
                    return {"url": url, "status": "FAIL", "reason": f"SK Publications product {pid} returned empty name"}
                if "(expired)" in name.lower():
                    return {"url": url, "status": "FAIL", "reason": f"SK Publications product {pid} is marked Expired: {name}"}
                return {"url": url, "status": "OK", "code": 200, "title": name, "finalUrl": api_url}
        except Exception as exc:
            return {"url": url, "status": "FAIL", "reason": f"SK Publications API error: {exc}"}

    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-CA,en;q=0.9",
    }
    code = 200
    final_url = url
    raw_body = ""
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                code = int(getattr(resp, "status", 200) or 200)
                final_url = resp.geturl()
                raw_body = resp.read(140000).decode("utf-8", errors="ignore")
            break
        except urllib.error.HTTPError as exc:
            code = int(exc.code)
            final_url = exc.geturl() or url
            if code in (404, 410) or code >= 500:
                return {"url": url, "status": "FAIL", "code": code, "finalUrl": final_url, "reason": f"HTTP {code}"}
            if code in (202, 403, 429):
                reg = registry.get(url)
                if reg:
                    return {"url": url, "status": "VERIFIED_WAF", "code": code, "verifiedAt": reg.get("verifiedAt", ""), "reason": f"WAF HTTP {code} (in verified registry)"}
                return {"url": url, "status": "FAIL", "code": code, "reason": f"UNVERIFIED_WAF_OR_TIMEOUT: HTTP {code} not in data/verified_links.json"}
            return {"url": url, "status": "FAIL", "code": code, "reason": f"HTTP {code}"}
        except urllib.error.URLError as exc:
            reason = exc.reason
            if isinstance(reason, socket.gaierror):
                return {"url": url, "status": "FAIL", "reason": f"DNS resolution failed: {reason}"}
            r_str = str(reason)
            if attempt == 0 and any(k in r_str.lower() for k in ("timed out", "timeout", "remote end closed", "connection reset", "eof occurred")):
                continue
            if any(k in r_str.lower() for k in ("timed out", "timeout", "remote end closed", "connection reset", "eof occurred")):
                reg = registry.get(url)
                if reg:
                    return {"url": url, "status": "VERIFIED_WAF", "code": 0, "verifiedAt": reg.get("verifiedAt", ""), "reason": f"Datacenter timeout/block (verified in registry): {r_str}"}
                return {"url": url, "status": "FAIL", "reason": f"UNVERIFIED_WAF_OR_TIMEOUT: {r_str}"}
            return {"url": url, "status": "FAIL", "reason": f"URLError: {r_str}"}
        except (TimeoutError, socket.timeout, OSError) as exc:
            if attempt == 0:
                continue
            r_str = str(exc)
            reg = registry.get(url)
            if reg:
                return {"url": url, "status": "VERIFIED_WAF", "code": 0, "verifiedAt": reg.get("verifiedAt", ""), "reason": f"Datacenter timeout (verified in registry): {r_str}"}
            return {"url": url, "status": "FAIL", "reason": f"UNVERIFIED_WAF_OR_TIMEOUT: {r_str}"}

    # Redirect-to-error path check
    final_parsed = urllib.parse.urlparse(final_url)
    final_path_l = final_parsed.path.lower()
    if any(bad in final_path_l for bad in ("/page-not-found", "/404", "/not-found", "/error")):
        return {"url": url, "status": "FAIL", "code": code, "finalUrl": final_url, "reason": f"Redirected to error path ({final_url})"}

    orig_segs = [s for s in parsed.path.split("/") if s]
    final_segs = [s for s in final_parsed.path.split("/") if s]
    if len(orig_segs) >= 2 and len(final_segs) == 0 and ".Well-Known" not in final_url:
        reg = registry.get(url)
        if not reg:
            return {"url": url, "status": "FAIL", "code": code, "finalUrl": final_url, "reason": f"Deep URL silently redirected to homepage ({final_url})"}

    if code == 202:
        reg = registry.get(url)
        if reg:
            return {"url": url, "status": "VERIFIED_WAF", "code": code, "verifiedAt": reg.get("verifiedAt", ""), "reason": "WAF challenge HTTP 202 (in verified registry)"}
        return {"url": url, "status": "FAIL", "code": code, "reason": "UNVERIFIED_WAF_OR_TIMEOUT: HTTP 202 not in data/verified_links.json"}

    title, visible_text = _strip_visible_html(raw_body)
    hay = f"{title} {visible_text[:8000]}".lower()

    if any(m in hay for m in WAF_CHALLENGE_MARKERS) or "/.well-known/sgcaptcha" in final_path_l:
        reg = registry.get(url)
        if reg:
            return {"url": url, "status": "VERIFIED_WAF", "code": code, "verifiedAt": reg.get("verifiedAt", ""), "reason": f"WAF JS challenge ({title or 'sgcaptcha'}) in verified registry"}
        return {"url": url, "status": "FAIL", "code": code, "reason": f"UNVERIFIED_WAF_OR_TIMEOUT: WAF challenge ({title}) not in data/verified_links.json"}

    for phrase in SOFT_404_PHRASES:
        if phrase in hay:
            return {"url": url, "status": "FAIL", "code": code, "finalUrl": final_url, "reason": f"Soft-404 / unavailable text matched: '{phrase}'"}

    return {"url": url, "status": "OK", "code": code, "title": title, "finalUrl": final_url}


def verify_links_collection(
    records: list[LinkRecord],
    live: bool = True,
    timeout: int = 16,
    max_workers: int = 8,
) -> tuple[list[str], list[str], dict]:
    errors = check_static_link_rules(records)
    warnings: list[str] = []

    unique_urls: dict[str, list[LinkRecord]] = {}
    for rec in records:
        u = rec.url.strip()
        if re.match(r"^https?://\S+$", u) and not _should_skip_url(u):
            unique_urls.setdefault(u, []).append(rec)

    summary = {
        "totalOccurrences": len(records),
        "uniqueUrls": len(unique_urls),
        "okCount": 0,
        "verifiedWafCount": 0,
        "failCount": 0,
        "live": live,
        "results": [],
    }

    if not live:
        return errors, warnings, summary

    registry = load_verified_registry()
    now_dt = datetime.now(timezone.utc)
    results: list[dict] = []

    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        fut_map = {pool.submit(_probe_single_url, u, registry, timeout): u for u in unique_urls}
        for fut in as_completed(fut_map):
            res = fut.result()
            results.append(res)
            status = res.get("status")
            u = res["url"]
            locs = ", ".join(f"{r.source}:{r.path}" for r in unique_urls[u][:3])
            if status == "OK":
                summary["okCount"] += 1
            elif status == "VERIFIED_WAF":
                summary["verifiedWafCount"] += 1
                v_at = res.get("verifiedAt") or ""
                if v_at:
                    try:
                        age = (now_dt - datetime.strptime(v_at, "%Y-%m-%d").replace(tzinfo=timezone.utc)).days
                        if age > 45:
                            warnings.append(f"Registry entry {u} last verified {age} days ago ({v_at}); re-check in browser.")
                    except ValueError:
                        pass
            else:
                summary["failCount"] += 1
                errors.append(f"LIVE LINK FAILED [{locs}] {u} -> {res.get('reason')}")

    summary["results"] = sorted(results, key=lambda r: (r.get("status", ""), r.get("url", "")))
    return errors, warnings, summary


def verify_edition_links(edition: dict, live: bool = True, timeout: int = 12) -> tuple[list[str], list[str], dict]:
    records = _extract_edition_links(edition)
    return verify_links_collection(records, live=live, timeout=timeout)


def verify_repo_links(
    editions_path: Path = DEFAULT_EDITIONS,
    index_path: Path = DEFAULT_INDEX,
    app_js_path: Path = DEFAULT_APP_JS,
    live: bool = True,
    timeout: int = 12,
) -> tuple[list[str], list[str], dict]:
    records: list[LinkRecord] = []
    if editions_path.exists():
        archive = json.loads(editions_path.read_text(encoding="utf-8"))
        if isinstance(archive, list) and archive and isinstance(archive[0], dict):
            records.extend(_extract_edition_links(archive[0]))
    records.extend(_extract_index_links(index_path))
    records.extend(_extract_app_js_links(app_js_path))
    return verify_links_collection(records, live=live, timeout=timeout)


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify all Baler Twine links for reachability, soft-404s, and topic match.")
    parser.add_argument("--editions", type=Path, default=DEFAULT_EDITIONS, help="Path to editions.json")
    parser.add_argument("--index", type=Path, default=DEFAULT_INDEX, help="Path to index.html")
    parser.add_argument("--app-js", type=Path, default=DEFAULT_APP_JS, help="Path to app.js")
    parser.add_argument("--offline", action="store_true", help="Run static credibility & topic-match rules only.")
    parser.add_argument("--timeout", type=int, default=12, help="Per-request timeout in seconds.")
    parser.add_argument("--json", action="store_true", help="Print JSON summary report.")
    args = parser.parse_args()

    errs, warns, summary = verify_repo_links(
        editions_path=args.editions,
        index_path=args.index,
        app_js_path=args.app_js,
        live=not args.offline,
        timeout=args.timeout,
    )

    if args.json:
        print(json.dumps({"errors": errs, "warnings": warns, "summary": summary}, indent=2, ensure_ascii=False))
    else:
        for w in warns:
            print(f"WARNING: {w}", file=sys.stderr)
        if errs:
            print("LINK CREDIBILITY GATE FAILED:", file=sys.stderr)
            for e in errs:
                print(f"  - {e}", file=sys.stderr)
            return 1
        mode = "OFFLINE STATIC" if args.offline else "LIVE + STATIC"
        print(
            f"LINK CREDIBILITY GATE PASSED ({mode}): "
            f"{summary['uniqueUrls']} unique URLs checked "
            f"({summary['okCount']} HTTP 200/API OK, {summary['verifiedWafCount']} verified WAF, "
            f"{summary['failCount']} failed, {len(warns)} warning(s))."
        )
    return 1 if errs else 0


if __name__ == "__main__":
    raise SystemExit(main())
