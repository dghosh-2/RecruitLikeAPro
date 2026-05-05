-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  google_access_token TEXT,
  google_refresh_token TEXT,
  google_token_expiry TIMESTAMPTZ,
  job_type_preference TEXT DEFAULT 'both' CHECK (job_type_preference IN ('fulltime', 'intern', 'both')),
  spreadsheet_id TEXT,
  onboarding_complete BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Industries table (user-defined segments)
CREATE TABLE industries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sheet_tab_id INTEGER,
  position INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Companies to track
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  industry_id UUID REFERENCES industries(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  careers_url TEXT NOT NULL,
  last_scanned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Scraped jobs
CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT,
  job_type TEXT DEFAULT 'unknown' CHECK (job_type IN ('fulltime', 'intern', 'unknown')),
  is_new BOOLEAN DEFAULT TRUE,
  is_selected BOOLEAN DEFAULT FALSE,
  application_status TEXT DEFAULT 'not_applied' CHECK (application_status IN ('not_applied', 'applied', 'rejected', 'interviewing', 'offer', 'accepted', 'declined')),
  interview_status TEXT,
  notes TEXT,
  first_seen_at TIMESTAMPTZ DEFAULT NOW(),
  sheet_row_index INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_industries_user_id ON industries(user_id);
CREATE INDEX idx_companies_user_id ON companies(user_id);
CREATE INDEX idx_companies_industry_id ON companies(industry_id);
CREATE INDEX idx_jobs_company_id ON jobs(company_id);
CREATE INDEX idx_jobs_is_new ON jobs(is_new);
CREATE INDEX idx_jobs_is_selected ON jobs(is_selected);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE industries ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

-- RLS Policies (permissive for now - tighten based on your auth setup)
CREATE POLICY "Enable all for users" ON users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all for industries" ON industries FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all for companies" ON companies FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all for jobs" ON jobs FOR ALL USING (true) WITH CHECK (true);
