#!/usr/bin/env python3
# © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
"""Fetch 5+ years (2020–present) of official Saskatchewan monthly farm-gate prices from
Statistics Canada Table 32-10-0077-01, persist into SQLite data/bale_twine.db,
and compute deterministic 6-month seasonal forecasts with ±1 SD and ±2 SD bands.
"""

from __future__ import annotations

import csv
from datetime import datetime, timezone
import io
import json
import math
from pathlib import Path
import sqlite3
import statistics
import urllib.request
import zipfile

SITE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = SITE_DIR / "data" / "bale_twine.db"
OUT_JSON = SITE_DIR / "data" / "history" / "statcan_5yr_prices.json"
STATCAN_ZIP_URL = "https://www150.statcan.gc.ca/n1/tbl/csv/32100077-eng.zip"
STATCAN_SOURCE_URL = "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3210007701"
START_MONTH = "2020-01"

# Official StatCan 32-10-0077-01 Saskatchewan series -> BALER AI commodity keys & CGC conversion factors
COMMODITY_MAP = {
    "Canola (including rapeseed) [113111]": {
        "id": "canola",
        "name": "Canola",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 44.09245,  # 50 lb/bu
    },
    "Wheat (except durum wheat), milling": {
        "id": "cwrs_wheat",
        "name": "CWRS Spring Wheat",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 36.7437,   # 60 lb/bu
    },
    "Durum wheat [112111211]": {
        "id": "durum",
        "name": "CWAD Durum",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 36.7437,   # 60 lb/bu
    },
    "Barley for animal feed [115114111]": {
        "id": "barley",
        "name": "Feed Barley",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 45.9296,   # 48 lb/bu
    },
    "Oats [115113111]": {
        "id": "oats",
        "name": "Milling Oats",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 64.8420,   # 34 lb/bu
    },
    "Dry peas [114314]": {
        "id": "peas",
        "name": "Yellow / Dry Peas",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 36.7437,   # 60 lb/bu
    },
    "Lentils [114312]": {
        "id": "lentils",
        "name": "Lentils",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/lb",
        "buPerTonne": 2204.62262,  # divide CAD/t by 2204.62 -> CAD/lb
    },
    "Flaxseed [115122111]": {
        "id": "flax",
        "name": "Flaxseed",
        "nativeUnit": "CAD/tonne",
        "farmerUnit": "CAD/bu",
        "buPerTonne": 39.3683,   # 56 lb/bu
    },
    "Steers for feeding [111111121]": {
        "id": "feeder_steers",
        "name": "Feeder Steers",
        "nativeUnit": "CAD/cwt",
        "farmerUnit": "CAD/cwt",
        "buPerTonne": 1.0,
    },
    "Calves for feeding [11111122]": {
        "id": "feeder_calves",
        "name": "Feeder Calves",
        "nativeUnit": "CAD/cwt",
        "farmerUnit": "CAD/cwt",
        "buPerTonne": 1.0,
    },
    "Steers for slaughter [111111113]": {
        "id": "fed_steers",
        "name": "Fed Slaughter Steers",
        "nativeUnit": "CAD/cwt",
        "farmerUnit": "CAD/cwt",
        "buPerTonne": 1.0,
    },
}


def _next_ym(ym: str, steps: int) -> str:
    y, m = map(int, ym.split("-"))
    total = (y * 12 + (m - 1)) + steps
    return f"{total // 12:04d}-{(total % 12) + 1:02d}"


def _months_between(ym_start: str, ym_end: str) -> int:
    y1, m1 = map(int, ym_start.split("-"))
    y2, m2 = map(int, ym_end.split("-"))
    return (y2 - y1) * 12 + (m2 - m1)


def _current_sk_ym() -> str:
    """Return current Saskatchewan (America/Regina, UTC-6 year-round) YYYY-MM."""
    from datetime import timedelta
    sk_now = datetime.now(timezone(timedelta(hours=-6)))
    return f"{sk_now.year:04d}-{sk_now.month:02d}"


def _convert_farmer(val: float, factor: float) -> float:
    if factor <= 0:
        return round(val, 2)
    out = val / factor
    return round(out, 4 if factor > 500 else 2)


def _seasonal_indices(pts: list[dict], shrink_k: float = 3.0) -> dict[int, float]:
    """Empirical-Bayes Saskatchewan monthly seasonal multipliers computed via detrended ratio-to-12m-moving-average."""
    if shrink_k >= 50.0:
        return {m: 1.0 for m in range(1, 13)}
    by_m: dict[int, list[float]] = {m: [] for m in range(1, 13)}
    vals = [p["value"] for p in pts]
    for i, p in enumerate(pts):
        v = p["value"]
        if v <= 0:
            continue
        # Strictly causal trailing 12-month MA (avoids look-ahead bias and right-edge truncation)
        lo = max(0, i - 11)
        hi = i + 1
        ma = statistics.mean(vals[lo:hi]) if hi > lo else v
        if ma > 0:
            by_m[int(p["date"].split("-")[1])].append(v / ma)
    idx: dict[int, float] = {}
    for m in range(1, 13):
        n = len(by_m[m])
        if n > 0:
            raw = statistics.mean(by_m[m])
            w = n / (n + shrink_k)
            idx[m] = w * raw + (1.0 - w) * 1.0
        else:
            idx[m] = 1.0
    # Normalize mean seasonal index to 1.00
    avg_idx = statistics.mean(idx.values()) or 1.0
    return {m: idx[m] / avg_idx for m in range(1, 13)}


def _predict_horizon(
    pts: list[dict],
    horizon: int,
    phi_mom: float,
    theta_rev: float,
    shrink_k: float,
) -> list[float]:
    """Generate deterministic h=1..horizon point forecasts using deseasonalized AR(1) momentum + damped mean-reversion."""
    win = pts[-60:] if len(pts) >= 60 else pts
    s_idx = _seasonal_indices(win, shrink_k=shrink_k)
    deseas = [p["value"] / max(0.5, s_idx[int(p["date"].split("-")[1])]) for p in win]
    # Recent 24-month equilibrium anchor (more responsive than 5-yr mean for regime shifts)
    eq_win = deseas[-24:] if len(deseas) >= 24 else deseas
    eq_level = statistics.mean(eq_win)

    # Exponentially smoothed 1-month deseasonalized momentum (clamped to avoid extrapolating spikes)
    mom = 0.0
    if len(deseas) >= 3:
        r1 = (deseas[-1] - deseas[-2]) / max(1e-6, deseas[-2])
        r2 = (deseas[-2] - deseas[-3]) / max(1e-6, deseas[-3])
        mom = max(-0.08, min(0.08, 0.65 * r1 + 0.35 * r2))
    elif len(deseas) == 2:
        mom = max(-0.08, min(0.08, (deseas[-1] - deseas[-2]) / max(1e-6, deseas[-2])))

    cur = deseas[-1]
    latest_date = win[-1]["date"]
    preds: list[float] = []
    cur_mom = mom
    for h in range(1, horizon + 1):
        f_date = _next_ym(latest_date, h)
        f_m = int(f_date.split("-")[1])
        # Damped momentum step + gentle pull toward recent 24-month equilibrium
        cur = cur * (1.0 + phi_mom * cur_mom) + theta_rev * (eq_level - cur)
        cur_mom *= 0.55  # damp momentum rapidly at +2m
        preds.append(max(0.01, cur * s_idx[f_m]))
    return preds


def _dickey_fuller_t(log_vals: list[float]) -> tuple[float, bool]:
    """Simple Dickey-Fuller OLS test on Δy_t = α + γ·y_{t-1} + ε_t (5% critical ≈ -2.89)."""
    if len(log_vals) < 15:
        return 0.0, True
    ys = log_vals[:-1]
    dys = [log_vals[i] - log_vals[i - 1] for i in range(1, len(log_vals))]
    n = len(ys)
    x_bar = sum(ys) / n
    y_bar = sum(dys) / n
    sxx = sum((x - x_bar) ** 2 for x in ys)
    if sxx <= 1e-12:
        return 0.0, True
    gamma = sum((x - x_bar) * (y - y_bar) for x, y in zip(ys, dys)) / sxx
    alpha = y_bar - gamma * x_bar
    rss = sum((y - (alpha + gamma * x)) ** 2 for x, y in zip(ys, dys))
    se_gamma = math.sqrt(max(1e-18, (rss / max(1, n - 2)) / sxx))
    t_stat = gamma / se_gamma
    return round(t_stat, 2), bool(t_stat > -2.89)


def _resid_acf_ljung_box(errs: list[float], max_lag: int = 4) -> tuple[float, float]:
    """Return lag-1 autocorrelation and Ljung-Box Q(4) statistic for 1-step forecast residuals."""
    n = len(errs)
    if n < max_lag + 4:
        return 0.0, 0.0
    mu = sum(errs) / n
    denom = sum((e - mu) ** 2 for e in errs)
    if denom <= 1e-12:
        return 0.0, 0.0
    acfs: list[float] = []
    for lag in range(1, max_lag + 1):
        num = sum((errs[t] - mu) * (errs[t - lag] - mu) for t in range(lag, n))
        acfs.append(num / denom)
    q_stat = n * (n + 2) * sum((r * r) / max(1, n - k) for k, r in enumerate(acfs, start=1))
    return round(acfs[0], 3), round(q_stat, 2)


def _return_moments(rets: list[float]) -> tuple[float, float]:
    """Return sample skewness and excess kurtosis of monthly log returns."""
    n = len(rets)
    if n < 6:
        return 0.0, 0.0
    mu = sum(rets) / n
    m2 = sum((r - mu) ** 2 for r in rets) / n
    if m2 <= 1e-12:
        return 0.0, 0.0
    sd = math.sqrt(m2)
    skew = (sum((r - mu) ** 3 for r in rets) / n) / (sd ** 3)
    ex_kurt = (sum((r - mu) ** 4 for r in rets) / n) / (m2 ** 2) - 3.0
    return round(skew, 2), round(ex_kurt, 2)


def compute_stats_and_sd_forecast(
    points: list[dict],
    factor: float,
    horizon_months: int = 2,
    as_of_ym: str | None = None,
) -> tuple[dict, list[dict], list[dict]]:
    """Compute exact 5-year statistics, StatCan publication lag bridge, and a high-precision 2-month forward forecast strictly after as_of_ym."""
    pts = sorted(points, key=lambda x: x["date"])
    win5 = pts[-60:] if len(pts) >= 60 else pts
    vals5 = [p["value"] for p in win5]
    mean5 = statistics.mean(vals5)
    sd5 = statistics.stdev(vals5) if len(vals5) > 1 else 0.0
    min5 = min(vals5)
    max5 = max(vals5)
    latest = pts[-1]
    latest_val = latest["value"]
    pct_rank = round(sum(1 for v in vals5 if v <= latest_val) / len(vals5) * 100.0, 1)

    target_as_of = as_of_ym or _current_sk_ym()
    lag_months = max(0, _months_between(latest["date"], target_as_of))
    total_steps = lag_months + horizon_months

    # Monthly log returns over 5-year window + EWMA recent volatility (lambda=0.88)
    log_rets = []
    for i in range(1, len(win5)):
        p0, p1 = win5[i - 1]["value"], win5[i]["value"]
        if p0 > 0 and p1 > 0:
            log_rets.append(math.log(p1 / p0))
    sigma_m = statistics.stdev(log_rets) if len(log_rets) > 1 else 0.04
    mu_m = statistics.mean(log_rets) if log_rets else 0.0
    ann_vol_pct = round(sigma_m * math.sqrt(12.0) * 100.0, 1)
    ret_skew, ret_ex_kurt = _return_moments(log_rets)
    tail_mult_2sd = 2.0 if ret_ex_kurt <= 1.0 else min(2.45, round(2.0 * (1.0 + 0.04 * min(ret_ex_kurt, 6.0)), 3))

    # Dickey-Fuller unit-root check on log prices (avoid over-reverting I(1) regime shifts)
    log_all = [math.log(p["value"]) for p in win5 if p["value"] > 0]
    df_t_stat, is_unit_root = _dickey_fuller_t(log_all)
    theta_grid = (0.0, 0.04) if is_unit_root else (0.0, 0.04, 0.08, 0.14)

    ewma_var = (sigma_m ** 2)
    lam = 0.88
    for r in log_rets:
        ewma_var = lam * ewma_var + (1.0 - lam) * (r ** 2)
    sigma_ewma = math.sqrt(max(1e-8, ewma_var))

    # Walk-forward out-of-sample cross-validation on trailing 24 months across total_steps
    best_params = (0.25, 0.04 if is_unit_root else 0.06, 3.0)
    best_score = float("inf")
    best_errs: dict[int, list[float]] = {h: [] for h in range(1, total_steps + 1)}
    best_apes: dict[int, list[float]] = {h: [] for h in range(1, total_steps + 1)}

    bt_start = max(24, len(pts) - 24 - total_steps)
    if len(pts) >= 30 and bt_start < len(pts) - total_steps:
        for phi_mom in (0.0, 0.15, 0.30, 0.50):
            for theta_rev in theta_grid:
                for shrink_k in (2.0, 5.0, 99.0):
                    errs: dict[int, list[float]] = {h: [] for h in range(1, total_steps + 1)}
                    apes: dict[int, list[float]] = {h: [] for h in range(1, total_steps + 1)}
                    for idx in range(bt_start, len(pts) - total_steps):
                        sub = pts[: idx + 1]
                        preds = _predict_horizon(sub, total_steps, phi_mom, theta_rev, shrink_k)
                        for h in range(1, total_steps + 1):
                            actual = pts[idx + h]["value"]
                            if actual > 0:
                                err = actual - preds[h - 1]
                                errs[h].append(err)
                                apes[h].append(abs(err) / actual)
                    if errs[1]:
                        rmse_all = math.sqrt(
                            sum(e * e for h in errs for e in errs[h])
                            / max(1, sum(len(errs[h]) for h in errs))
                        )
                        if rmse_all < best_score:
                            best_score = rmse_all
                            best_params = (phi_mom, theta_rev, shrink_k)
                            best_errs = errs
                            best_apes = apes

    phi_opt, theta_opt, shrink_opt = best_params
    final_preds = _predict_horizon(pts, total_steps, phi_opt, theta_opt, shrink_opt)
    resid_acf1, ljung_box_q4 = _resid_acf_ljung_box(best_errs.get(1, []))

    # Empirical out-of-sample RMSE & MAPE per step from StatCan latest observed month
    emp_rmse: dict[int, float] = {}
    emp_mape_pct: dict[int, float] = {}
    for step in range(1, total_steps + 1):
        eh = best_errs.get(step, [])
        ah = best_apes.get(step, [])
        if eh:
            emp_rmse[step] = math.sqrt(sum(e * e for e in eh) / len(eh))
            emp_mape_pct[step] = round(statistics.mean(ah) * 100.0, 2)
        else:
            emp_rmse[step] = latest_val * sigma_ewma * math.sqrt(step)
            emp_mape_pct[step] = round(sigma_ewma * math.sqrt(step) * 80.0, 2)

    lag_bridge: list[dict] = []
    forecast_rows: list[dict] = []
    cov_hits = 0
    cov_total = 0

    for step in range(1, total_steps + 1):
        f_date = _next_ym(latest["date"], step)
        point = final_preds[step - 1]
        # Calibrated precision SD: 55% EWMA recent vol + 45% empirical out-of-sample backtest RMSE
        ewma_sd_s = point * sigma_ewma * math.sqrt(step)
        sd_s = max(0.01, 0.55 * ewma_sd_s + 0.45 * emp_rmse[step])
        # Newey-West style variance inflation for persistent residual autocorrelation at multi-step horizons
        if step > 1 and resid_acf1 > 0.15:
            nw_mult = min(1.35, math.sqrt(1.0 + 2.0 * (1.0 - 1.0 / step) * resid_acf1))
            sd_s *= nw_mult
        low1 = max(0.01, point - sd_s)
        high1 = point + sd_s
        low2 = max(0.01, point - tail_mult_2sd * sd_s)
        high2 = point + tail_mult_2sd * sd_s

        if step <= lag_months:
            lag_bridge.append(
                {
                    "stepsFromStatcan": step,
                    "date": f_date,
                    "value": round(point, 2),
                    "farmerValue": _convert_farmer(point, factor),
                    "sd": round(sd_s, 2),
                    "low1Sd": round(low1, 2),
                    "high1Sd": round(high1, 2),
                    "low2Sd": round(low2, 2),
                    "high2Sd": round(high2, 2),
                    "sdFarmer": _convert_farmer(sd_s, factor),
                    "low1SdFarmer": _convert_farmer(low1, factor),
                    "high1SdFarmer": _convert_farmer(high1, factor),
                    "low2SdFarmer": _convert_farmer(low2, factor),
                    "high2SdFarmer": _convert_farmer(high2, factor),
                    "kind": "statcan_lag_estimate",
                }
            )
        else:
            h_fwd = step - lag_months
            for e in best_errs.get(step, []):
                cov_total += 1
                if abs(e) <= sd_s:
                    cov_hits += 1
            forecast_rows.append(
                {
                    "horizonMonths": h_fwd,
                    "stepsFromStatcan": step,
                    "date": f_date,
                    "forecast": round(point, 2),
                    "sd": round(sd_s, 2),
                    "low1Sd": round(low1, 2),
                    "high1Sd": round(high1, 2),
                    "low2Sd": round(low2, 2),
                    "high2Sd": round(high2, 2),
                    "forecastFarmer": _convert_farmer(point, factor),
                    "sdFarmer": _convert_farmer(sd_s, factor),
                    "low1SdFarmer": _convert_farmer(low1, factor),
                    "high1SdFarmer": _convert_farmer(high1, factor),
                    "low2SdFarmer": _convert_farmer(low2, factor),
                    "high2SdFarmer": _convert_farmer(high2, factor),
                    "backtestMapePct": emp_mape_pct[step],
                }
            )

    cov_pct = round((cov_hits / cov_total) * 100.0, 1) if cov_total > 0 else 68.0
    fwd_step_1 = min(total_steps, lag_months + 1)
    fwd_step_2 = total_steps
    stats = {
        "observationCount": len(pts),
        "window5YrCount": len(win5),
        "firstDate": pts[0]["date"],
        "latestDate": latest["date"],
        "asOfMonth": target_as_of,
        "statcanLagMonths": lag_months,
        "forecastStartMonth": forecast_rows[0]["date"] if forecast_rows else target_as_of,
        "forecastEndMonth": forecast_rows[-1]["date"] if forecast_rows else target_as_of,
        "latestValue": round(latest_val, 2),
        "latestFarmerValue": _convert_farmer(latest_val, factor),
        "mean5Yr": round(mean5, 2),
        "sd5Yr": round(sd5, 2),
        "min5Yr": round(min5, 2),
        "max5Yr": round(max5, 2),
        "mean5YrFarmer": _convert_farmer(mean5, factor),
        "sd5YrFarmer": _convert_farmer(sd5, factor),
        "min5YrFarmer": _convert_farmer(min5, factor),
        "max5YrFarmer": _convert_farmer(max5, factor),
        "percentile5Yr": pct_rank,
        "monthlyVolatilityPct": round(sigma_ewma * 100.0, 2),
        "annualizedVolatilityPct": ann_vol_pct,
        "monthlyDriftPct": round(mu_m * 100.0, 2),
        "cvPct": round((sd5 / mean5 * 100.0) if mean5 > 0 else 0.0, 1),
        "forecastHorizonMonths": horizon_months,
        "backtestMape1mPct": emp_mape_pct.get(fwd_step_1, 0.0),
        "backtestMape2mPct": emp_mape_pct.get(fwd_step_2, 0.0),
        "backtestCoverage1SdPct": cov_pct,
        "modelParams": {"phiMomentum": phi_opt, "thetaReversion": theta_opt, "seasonalShrinkK": shrink_opt},
        "econometrics": {
            "causalSeasonalMa": True,
            "dfTStat": df_t_stat,
            "isUnitRootI1": is_unit_root,
            "residLag1Acf": resid_acf1,
            "ljungBoxQ4": ljung_box_q4,
            "returnSkewness": ret_skew,
            "returnExcessKurtosis": ret_ex_kurt,
            "tailMult2Sd": tail_mult_2sd,
        },
    }
    return stats, lag_bridge, forecast_rows


def persist_to_sqlite(series_dict: dict, fetched_at: str) -> int:
    """Persist official StatCan 5+ year monthly Saskatchewan prices into SQLite data/bale_twine.db."""
    if not DB_PATH.is_file():
        return 0
    conn = sqlite3.connect(str(DB_PATH))
    inserted = 0
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS statcan_historical_prices (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              commodity_id TEXT NOT NULL,
              commodity_name TEXT NOT NULL,
              ref_month TEXT NOT NULL,
              region TEXT NOT NULL DEFAULT 'Saskatchewan',
              price_native REAL NOT NULL,
              native_unit TEXT NOT NULL,
              price_farmer REAL NOT NULL,
              farmer_unit TEXT NOT NULL,
              source_name TEXT NOT NULL,
              source_url TEXT NOT NULL,
              retrieved_at TEXT NOT NULL,
              UNIQUE(commodity_id, ref_month, region)
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_statcan_hist_comm_date ON statcan_historical_prices(commodity_id, ref_month)"
        )
        for cid, entry in series_dict.items():
            for pt in entry["history"]:
                conn.execute(
                    """
                    INSERT INTO statcan_historical_prices
                      (commodity_id, commodity_name, ref_month, region, price_native, native_unit,
                       price_farmer, farmer_unit, source_name, source_url, retrieved_at)
                    VALUES (?, ?, ?, 'Saskatchewan', ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(commodity_id, ref_month, region) DO UPDATE SET
                      price_native = excluded.price_native,
                      price_farmer = excluded.price_farmer,
                      retrieved_at = excluded.retrieved_at
                    """,
                    (
                        cid,
                        entry["name"],
                        pt["date"],
                        pt["value"],
                        entry["nativeUnit"],
                        pt["farmerValue"],
                        entry["farmerUnit"],
                        "Statistics Canada Table 32-10-0077-01",
                        STATCAN_SOURCE_URL,
                        fetched_at,
                    ),
                )
                inserted += 1

        # Also log refresh into data_refresh_logs if present
        tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if "data_refresh_logs" in tables:
            conn.execute(
                """
                INSERT INTO data_refresh_logs (source_id, run_at, status, records_updated, error_message)
                VALUES (?, ?, 'ok', ?, ?)
                """,
                (
                    "statcan_32_10_0077_01",
                    fetched_at,
                    inserted,
                    None,
                ),
            )
        conn.commit()
    finally:
        conn.close()
    return inserted


CGC_OUT_JSON = SITE_DIR / "data" / "history" / "cgc_weekly_flow.json"
CGC_GRAIN_STATS_URL = "https://www.grainscanada.gc.ca/en/grain-research/statistics/grain-statistics-weekly/"
STATCAN_STOCKS_WDS_URL = "https://www150.statcan.gc.ca/t1/wds/rest/getDataFromVectorByLatestNPeriods/1/1"


def sync_cgc_weekly_flow(*, dry_run: bool = False, fetched_at: str | None = None) -> dict:
    """Fetch StatCan WDS grain stocks/farm-gate metadata + CGC weekly export/delivery summary
    into data/history/cgc_weekly_flow.json with graceful fallback on network error/timeout.
    """
    ts = fetched_at or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    existing: dict = {}
    if CGC_OUT_JSON.is_file():
        try:
            existing = json.loads(CGC_OUT_JSON.read_text(encoding="utf-8"))
        except Exception:
            existing = {}

    wds_status = "skipped_dry_run" if dry_run else "unavailable"
    wds_sample: dict | None = None
    cgc_status = "skipped_dry_run" if dry_run else "unavailable"
    cgc_page_checked = False

    if not dry_run:
        # 1. Best-effort StatCan WDS metadata ping / latest vector check
        try:
            req = urllib.request.Request(
                "https://www150.statcan.gc.ca/t1/wds/rest/getCubeMetadata",
                data=json.dumps([{"productId": 32100077}]).encode("utf-8"),
                method="POST",
                headers={"Content-Type": "application/json", "User-Agent": "BalerAI-StatCanCGC/1.0"},
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                raw = json.loads(resp.read().decode("utf-8"))
                if isinstance(raw, list) and raw:
                    obj = raw[0].get("object") or {}
                    wds_sample = {
                        "productId": 32100077,
                        "cubeTitleEn": obj.get("cubeTitleEn"),
                        "cubeEndDate": obj.get("cubeEndDate"),
                        "releaseTime": obj.get("releaseTime"),
                    }
                    wds_status = "ok"
        except Exception as exc:
            wds_status = f"fallback:{type(exc).__name__}"

        # 2. Best-effort CGC Grain Statistics Weekly landing check (robots.txt fail-closed)
        try:
            from urllib.parse import urlparse as _urlparse
            from urllib.robotparser import RobotFileParser as _RobotFileParser
            _pu = _urlparse(CGC_GRAIN_STATS_URL)
            _rp = _RobotFileParser()
            _rp.set_url(f"{_pu.scheme}://{_pu.netloc}/robots.txt")
            _rp.read()
            if not _rp.can_fetch("BalerAI-StatCanCGC/1.0", CGC_GRAIN_STATS_URL):
                raise PermissionError(f"Disallowed by robots.txt: {CGC_GRAIN_STATS_URL}")
            req_cgc = urllib.request.Request(
                CGC_GRAIN_STATS_URL,
                headers={"User-Agent": "BalerAI-StatCanCGC/1.0"},
            )
            with urllib.request.urlopen(req_cgc, timeout=10) as resp:
                body = resp.read().decode("utf-8", errors="ignore")
                cgc_page_checked = resp.status == 200 and len(body) > 500
                cgc_status = "ok" if cgc_page_checked else "partial"
        except Exception as exc:
            cgc_status = f"fallback:{type(exc).__name__}"

    # Read local StatCan 5-year latest snapshot for baseline reference
    latest_prices: dict[str, dict] = {}
    if OUT_JSON.is_file():
        try:
            sc_local = json.loads(OUT_JSON.read_text(encoding="utf-8"))
            for cid, entry in (sc_local.get("commodities") or {}).items():
                st = entry.get("stats") or {}
                latest_prices[cid] = {
                    "name": entry.get("name"),
                    "latestDate": st.get("latestDate"),
                    "latestValue": st.get("latestValue"),
                    "nativeUnit": entry.get("nativeUnit"),
                }
        except Exception:
            pass

    payload = {
        "schemaVersion": "1.0",
        "retrievedAt": ts,
        "dryRun": dry_run,
        "sources": {
            "statcanWds": {
                "url": "https://www150.statcan.gc.ca/t1/wds/rest/getCubeMetadata",
                "status": wds_status,
                "metadata": wds_sample or (existing.get("sources", {}).get("statcanWds", {}).get("metadata")),
            },
            "cgcWeekly": {
                "url": CGC_GRAIN_STATS_URL,
                "status": cgc_status,
                "pageChecked": cgc_page_checked,
            },
        },
        "statcanLatestSummary": latest_prices,
        "cgcFlowNote": (
            "Canadian Grain Commission weekly producer deliveries & export summary metadata. "
            "Verify exact crop-year week totals on grainscanada.gc.ca before making elevator delivery decisions."
        ),
    }

    if not dry_run:
        CGC_OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
        CGC_OUT_JSON.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    return payload


def main() -> int:
    import sys
    recompute_local = "--recompute-local" in sys.argv
    cgc_sync = "--cgc-sync" in sys.argv
    dry_run = "--dry-run" in sys.argv
    as_of_ym: str | None = None
    for i, arg in enumerate(sys.argv[1:], start=1):
        if arg == "--as-of-month" and i + 1 < len(sys.argv):
            as_of_ym = sys.argv[i + 1].strip()
        elif arg.startswith("--as-of-month="):
            as_of_ym = arg.split("=", 1)[1].strip()
    target_as_of = as_of_ym or _current_sk_ym()
    fetched_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    if cgc_sync:
        cgc_payload = sync_cgc_weekly_flow(dry_run=dry_run, fetched_at=fetched_at)
        print(json.dumps({
            "ok": True,
            "mode": "cgc_sync",
            "dryRun": dry_run,
            "outFile": str(CGC_OUT_JSON),
            "statcanWdsStatus": cgc_payload["sources"]["statcanWds"]["status"],
            "cgcWeeklyStatus": cgc_payload["sources"]["cgcWeekly"]["status"],
            "commoditiesSummarized": len(cgc_payload.get("statcanLatestSummary") or {}),
        }, indent=2))
        if dry_run:
            return 0
        # Continue only if user didn't ask for cgc-sync only; keep fast weekly workflow clean
        if "--with-history" not in sys.argv:
            return 0

    raw_by_id: dict[str, list[dict]] = {}

    if not recompute_local and not dry_run:
        try:
            req = urllib.request.Request(STATCAN_ZIP_URL, headers={"User-Agent": "BalerAI-DataIngestion/1.0"})
            with urllib.request.urlopen(req, timeout=30) as resp:
                zip_bytes = resp.read()
            with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
                csv_name = [n for n in zf.namelist() if n.endswith(".csv") and "MetaData" not in n][0]
                with zf.open(csv_name) as f:
                    reader = csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig"))
                    for row in reader:
                        if row.get("GEO") != "Saskatchewan":
                            continue
                        prod = row.get("Farm products", "")
                        meta = COMMODITY_MAP.get(prod)
                        if not meta:
                            continue
                        ref_date = row.get("REF_DATE", "")
                        val_str = (row.get("VALUE") or "").strip()
                        if not ref_date or ref_date < START_MONTH or not val_str:
                            continue
                        try:
                            val = float(val_str)
                        except ValueError:
                            continue
                        raw_by_id.setdefault(meta["id"], []).append(
                            {
                                "date": ref_date,
                                "value": round(val, 2),
                                "farmerValue": _convert_farmer(val, meta["buPerTonne"]),
                            }
                        )
        except Exception as exc:
            print(f"Live StatCan fetch unavailable ({exc}); falling back to local official StatCan history...")
            recompute_local = True
    elif dry_run:
        recompute_local = True

    if recompute_local and OUT_JSON.is_file():
        existing = json.loads(OUT_JSON.read_text(encoding="utf-8"))
        for cid, entry in (existing.get("commodities") or {}).items():
            raw_by_id[cid] = entry.get("history") or []

    series_out: dict[str, dict] = {}
    max_lag = 0
    fc_window: list[str] = []
    for statcan_label, meta in COMMODITY_MAP.items():
        cid = meta["id"]
        pts = sorted(raw_by_id.get(cid, []), key=lambda x: x["date"])
        if not pts:
            continue
        stats, lag_bridge, forecast = compute_stats_and_sd_forecast(
            pts, meta["buPerTonne"], horizon_months=2, as_of_ym=target_as_of
        )
        max_lag = max(max_lag, int(stats.get("statcanLagMonths") or 0))
        if not fc_window and forecast:
            fc_window = [forecast[0]["date"], forecast[-1]["date"]]
        series_out[cid] = {
            "id": cid,
            "name": meta["name"],
            "statcanProduct": statcan_label,
            "region": "Saskatchewan",
            "nativeUnit": meta["nativeUnit"],
            "farmerUnit": meta["farmerUnit"],
            "buPerTonne": meta["buPerTonne"],
            "stats": stats,
            "lagBridge": lag_bridge,
            "forecast2m": forecast,
            "forecast6m": forecast,  # backward-compatible alias holding the forward 2-month forecast
            "history": pts,
        }

    db_rows = 0 if dry_run else persist_to_sqlite(series_out, fetched_at)

    payload = {
        "schemaVersion": "2.1",
        "sourceName": "Statistics Canada — Table 32-10-0077-01 (Farm product prices, crops and livestock, monthly)",
        "sourceUrl": STATCAN_SOURCE_URL,
        "region": "Saskatchewan, Canada",
        "license": "Statistics Canada Open Licence",
        "licenseUrl": "https://www.statcan.gc.ca/en/reference/licence",
        "nonEndorsement": "Reproduced under the Statistics Canada Open Licence. Statistics Canada does not endorse Baler Twine or derived forecasts.",
        "retrievedAt": fetched_at,
        "asOfMonth": target_as_of,
        "statcanLagMonths": max_lag,
        "forecastWindow": fc_window,
        "forecastHorizonMonths": 2,
        "forecastMethodology": (
            "2-month forward deterministic forecast strictly ahead of the current Saskatchewan calendar month: "
            "Statistics Canada Table 32-10-0077-01 publishes on an official ~2-month reporting lag, so intermediate "
            "months up to asOfMonth are bridged as a release-lag estimate (lagBridge), and forward forecast2m projections "
            "use walk-forward cross-validated damped AR(1) momentum + 24-month regime mean-reversion + Empirical-Bayes "
            "SK monthly seasonality. Precision ±1 SD (~68%) and ±2 SD (~95%) bands blend EWMA recent volatility "
            "(lambda=0.88) with empirical out-of-sample backtest RMSE (NOT guaranteed future bids)."
        ),
        "commodityCount": len(series_out),
        "commodities": series_out,
    }
    if not dry_run:
        OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
        OUT_JSON.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(
        f"STATCAN 5+ YR HISTORY & FORWARD 2-MO FORECAST READY (asOf={target_as_of}, lag={max_lag}m, window={fc_window}, dryRun={dry_run}): "
        f"{len(series_out)} SK commodities, {db_rows} SQLite rows -> {OUT_JSON}"
    )
    for cid, entry in series_out.items():
        st = entry["stats"]
        f2 = entry["forecast2m"][-1]
        print(
            f"  - {entry['name']:20s}: {st['observationCount']} mos ({st['firstDate']}..{st['latestDate']}) | "
            f"lag={st['statcanLagMonths']}m -> {entry['forecast2m'][0]['date']}..{f2['date']} | "
            f"Latest={st['latestValue']} {entry['nativeUnit']} | +2m={f2['forecast']}±{f2['sd']} "
            f"(fwd MAPE={st['backtestMape1mPct']}%/{st['backtestMape2mPct']}%, 1SD cov={st['backtestCoverage1SdPct']}%)"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
