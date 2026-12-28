-- Migration 002: Per-Customer Saskatchewan Agro-Climate History & 10-Year Normal Comparison
CREATE TABLE IF NOT EXISTS customer_agro_climate (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_email TEXT NOT NULL,
  farm_id TEXT NOT NULL DEFAULT 'default',
  location_name TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  growing_season_year INTEGER NOT NULL,
  grow_rain_mm REAL NOT NULL,
  grow_rain_10yr_avg_mm REAL,
  grow_rain_status TEXT NOT NULL DEFAULT 'Average',
  grow_gdd5 INTEGER NOT NULL,
  grow_gdd5_10yr_avg INTEGER,
  grow_gdd5_status TEXT NOT NULL DEFAULT 'Average',
  winter_season_label TEXT NOT NULL,
  winter_snow_cm REAL NOT NULL,
  winter_snow_10yr_avg_cm REAL,
  winter_snow_status TEXT NOT NULL DEFAULT 'Average',
  next_14d_snow_cm REAL DEFAULT 0,
  next_14d_rain_mm REAL DEFAULT 0,
  source_name TEXT NOT NULL DEFAULT 'ECMWF ERA5-Land & ECCC GEM',
  recorded_at TEXT NOT NULL,
  UNIQUE(customer_email, farm_id, location_name, growing_season_year, winter_season_label)
);

CREATE INDEX IF NOT EXISTS idx_customer_agro_email ON customer_agro_climate(customer_email, recorded_at DESC);
