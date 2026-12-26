-- © 2026 BALER AI (Baler Twine — Saskatchewan Farm Intelligence). All Rights Reserved.
-- Migration 001: Core BALER AI normalized relational schema (23 entities + indexes)
-- Preserves all 31 existing weekly snapshot tables in data/bale_twine.db.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  applied_at TEXT NOT NULL
);

-- 1. users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'farmer' CHECK (role IN ('farmer', 'business', 'consultant', 'admin')),
  auth_method TEXT NOT NULL DEFAULT 'gmail',
  password_salt TEXT,
  password_hash TEXT,
  verified INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed', 'suspended')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_login_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

-- 2. farms
CREATE TABLE IF NOT EXISTS farms (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_name TEXT NOT NULL,
  operating_location TEXT DEFAULT '',
  soil_zone TEXT NOT NULL DEFAULT 'dark_brown' CHECK (soil_zone IN ('brown', 'dark_brown', 'black')),
  region_key TEXT NOT NULL DEFAULT 'central',
  operation_type TEXT NOT NULL DEFAULT 'mixed' CHECK (operation_type IN ('mixed', 'grain', 'cattle')),
  total_cultivated_acres REAL NOT NULL DEFAULT 0,
  livestock_summary TEXT DEFAULT '',
  machinery_summary TEXT DEFAULT '',
  fertilizer_program TEXT DEFAULT '',
  estimated_land_rent_per_acre REAL DEFAULT 0,
  other_expenses_json TEXT DEFAULT '{}',
  ai_share_prefs_json TEXT NOT NULL DEFAULT '{"soilZone":true,"acres":true,"crops":true,"yields":true,"expenses":false,"machinery":false,"livestock":true}',
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_farms_user ON farms(user_id);

-- 3. farm_locations
CREATE TABLE IF NOT EXISTS farm_locations (
  id TEXT PRIMARY KEY,
  farm_id TEXT NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  soil_zone TEXT NOT NULL DEFAULT 'dark_brown',
  eccc_hub TEXT DEFAULT 'central',
  is_primary INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_farm_locations_farm ON farm_locations(farm_id);

-- 4. farm_crops
CREATE TABLE IF NOT EXISTS farm_crops (
  id TEXT PRIMARY KEY,
  farm_id TEXT NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  crop_year INTEGER NOT NULL,
  crop_name TEXT NOT NULL,
  acres REAL NOT NULL DEFAULT 0,
  rotation_position INTEGER DEFAULT 1,
  expected_yield_bu_ac REAL DEFAULT 0,
  expected_price_cad REAL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_farm_crops_farm ON farm_crops(farm_id, crop_year);

-- 5. farm_expenses
CREATE TABLE IF NOT EXISTS farm_expenses (
  id TEXT PRIMARY KEY,
  farm_id TEXT NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  crop_year INTEGER NOT NULL,
  category TEXT NOT NULL,
  amount_per_acre REAL NOT NULL DEFAULT 0,
  annual_total REAL NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_farm_expenses_farm ON farm_expenses(farm_id, crop_year);

-- 6. machinery
CREATE TABLE IF NOT EXISTS machinery (
  id TEXT PRIMARY KEY,
  farm_id TEXT NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  make_model TEXT NOT NULL,
  model_year INTEGER,
  purchase_cost REAL DEFAULT 0,
  annual_hours REAL DEFAULT 0,
  ownership_type TEXT NOT NULL DEFAULT 'owned' CHECK (ownership_type IN ('owned', 'leased', 'rented', 'custom')),
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_machinery_farm ON machinery(farm_id);

-- 7. conversations
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id TEXT REFERENCES farms(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id, updated_at DESC);

-- 8. messages
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system', 'tool')),
  content TEXT NOT NULL,
  citations_json TEXT DEFAULT '[]',
  tool_calls_json TEXT DEFAULT '[]',
  provider TEXT DEFAULT '',
  model TEXT DEFAULT '',
  tokens_used INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at ASC);

-- 9. saved_calculations
CREATE TABLE IF NOT EXISTS saved_calculations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id TEXT REFERENCES farms(id) ON DELETE SET NULL,
  calculator_type TEXT NOT NULL CHECK (calculator_type IN ('breakeven', 'fertilizer', 'rotation', 'machinery', 'cashflow')),
  title TEXT NOT NULL,
  inputs_json TEXT NOT NULL,
  outputs_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_saved_calcs_user ON saved_calculations(user_id, calculator_type);

-- 10. calculation_scenarios
CREATE TABLE IF NOT EXISTS calculation_scenarios (
  id TEXT PRIMARY KEY,
  calculation_id TEXT NOT NULL REFERENCES saved_calculations(id) ON DELETE CASCADE,
  scenario_label TEXT NOT NULL,
  overrides_json TEXT NOT NULL,
  outputs_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_calc_scenarios_calc ON calculation_scenarios(calculation_id);

-- 11. commodities
CREATE TABLE IF NOT EXISTS commodities (
  id TEXT PRIMARY KEY,
  symbol TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  category TEXT NOT NULL
);

-- 12. market_observations
CREATE TABLE IF NOT EXISTS market_observations (
  id TEXT PRIMARY KEY,
  commodity_id TEXT NOT NULL REFERENCES commodities(id) ON DELETE CASCADE,
  location TEXT NOT NULL,
  quadrant TEXT DEFAULT '',
  observation_date TEXT NOT NULL,
  price_cad REAL,
  futures_cad REAL,
  basis_cad REAL,
  unit TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'verified_official',
  retrieved_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_market_obs_comm_date ON market_observations(commodity_id, observation_date DESC);

-- 13. input_products
CREATE TABLE IF NOT EXISTS input_products (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('fertilizer', 'seed', 'crop_protection', 'fuel', 'lubricants', 'supplies')),
  product_name TEXT NOT NULL,
  analysis_npks TEXT DEFAULT '',
  unit TEXT NOT NULL,
  registration_number TEXT DEFAULT '',
  notes TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_input_products_cat ON input_products(category);

-- 14. input_quotes
CREATE TABLE IF NOT EXISTS input_quotes (
  id TEXT PRIMARY KEY,
  product_id TEXT REFERENCES input_products(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  product_name TEXT NOT NULL,
  price_cad REAL NOT NULL,
  unit TEXT NOT NULL,
  location TEXT NOT NULL,
  supplier_name TEXT DEFAULT '',
  quote_date TEXT NOT NULL,
  specs TEXT DEFAULT '',
  verification_tier TEXT NOT NULL CHECK (verification_tier IN ('verified_supplier', 'user_submitted', 'historical_observation', 'estimated_fx_index')),
  moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('approved', 'pending', 'rejected')),
  submitted_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  source_url TEXT DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_input_quotes_cat_tier ON input_quotes(category, verification_tier, moderation_status);

-- 15. weather_observations
CREATE TABLE IF NOT EXISTS weather_observations (
  id TEXT PRIMARY KEY,
  hub_key TEXT NOT NULL,
  location_name TEXT NOT NULL,
  observed_date TEXT NOT NULL,
  temp_high_c REAL,
  temp_low_c REAL,
  precip_mm REAL,
  wind_kmh REAL,
  gdd_base5 REAL DEFAULT 0,
  soil_moisture_note TEXT DEFAULT '',
  alert_summary TEXT DEFAULT '',
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  retrieved_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_weather_obs_hub_date ON weather_observations(hub_key, observed_date DESC);

-- 16. agricultural_programs
CREATE TABLE IF NOT EXISTS agricultural_programs (
  id TEXT PRIMARY KEY,
  program_name TEXT NOT NULL,
  jurisdiction TEXT NOT NULL CHECK (jurisdiction IN ('Saskatchewan', 'Federal', 'Joint Fed-Prov')),
  department TEXT NOT NULL,
  farm_types TEXT NOT NULL DEFAULT 'all',
  category TEXT NOT NULL,
  funding_purpose TEXT DEFAULT '',
  eligibility_criteria TEXT NOT NULL,
  funding_amount TEXT DEFAULT 'Verify on official portal',
  deadline TEXT DEFAULT 'Ongoing',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'upcoming', 'closing_soon', 'closed')),
  official_source_name TEXT NOT NULL,
  official_source_url TEXT NOT NULL,
  last_verified_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ag_programs_jur_cat ON agricultural_programs(jurisdiction, category, status);

-- 17. business_profiles
CREATE TABLE IF NOT EXISTS business_profiles (
  id TEXT PRIMARY KEY,
  owner_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  business_name TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  phone TEXT DEFAULT '',
  website TEXT DEFAULT '',
  description TEXT DEFAULT '',
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('approved', 'pending', 'suspended')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_business_profiles_status ON business_profiles(approval_status);

-- 18. equipment_listings
CREATE TABLE IF NOT EXISTS equipment_listings (
  id TEXT PRIMARY KEY,
  business_id TEXT REFERENCES business_profiles(id) ON DELETE SET NULL,
  submitted_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('tractors', 'combines', 'seeders', 'sprayers', 'headers', 'trailers', 'parts', 'rentals', 'custom_services')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  price_cad REAL,
  price_note TEXT DEFAULT '',
  photo_url TEXT DEFAULT '',
  contact_details TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('approved', 'pending', 'flagged', 'rejected', 'expired')),
  report_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_equip_listings_cat_status ON equipment_listings(category, moderation_status);

-- 19. weekly_reports
CREATE TABLE IF NOT EXISTS weekly_reports (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  farm_id TEXT REFERENCES farms(id) ON DELETE SET NULL,
  edition_id TEXT NOT NULL,
  generated_at TEXT NOT NULL,
  source_dates_json TEXT NOT NULL,
  report_markdown TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_weekly_reports_user ON weekly_reports(user_id, generated_at DESC);

-- 20. data_sources
CREATE TABLE IF NOT EXISTS data_sources (
  id TEXT PRIMARY KEY,
  source_name TEXT NOT NULL UNIQUE,
  domain TEXT NOT NULL,
  source_url TEXT NOT NULL,
  document_type TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'verified_official',
  validity_days INTEGER NOT NULL DEFAULT 7,
  last_retrieved_at TEXT,
  last_published_date TEXT
);

-- 21. data_refresh_logs
CREATE TABLE IF NOT EXISTS data_refresh_logs (
  id TEXT PRIMARY KEY,
  source_id TEXT REFERENCES data_sources(id) ON DELETE SET NULL,
  run_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ok', 'degraded', 'failed')),
  records_updated INTEGER NOT NULL DEFAULT 0,
  error_message TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_refresh_logs_run ON data_refresh_logs(run_at DESC);

-- 22. subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_code TEXT NOT NULL DEFAULT 'FREE' CHECK (plan_code IN ('FREE', 'PRO', 'BUSINESS')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trialing', 'past_due', 'canceled')),
  ai_requests_used INTEGER NOT NULL DEFAULT 0,
  ai_requests_limit INTEGER NOT NULL DEFAULT 15,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  provider_customer_id TEXT DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);

-- 23. audit_logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT DEFAULT '',
  details_json TEXT DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
