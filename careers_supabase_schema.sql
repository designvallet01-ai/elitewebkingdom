-- Elite Web Kingdom — Careers & Internship Recruitment Schema (Phase 07)
-- Optional dedicated tables if migrating from compiler_telemetry/leads JSON storage.

CREATE TABLE IF NOT EXISTS career_listings (
  id TEXT PRIMARY KEY,
  listing_type TEXT NOT NULL CHECK (listing_type IN ('job', 'internship')),
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  employment_type TEXT NOT NULL,
  work_arrangement TEXT NOT NULL,
  experience_req TEXT,
  skills TEXT,
  description TEXT NOT NULL,
  responsibilities TEXT,
  learning_objectives TEXT,
  duration TEXT,
  eligibility TEXT,
  deadline DATE,
  published BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS career_applications (
  reference_id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  location TEXT NOT NULL,
  position TEXT NOT NULL,
  education TEXT NOT NULL,
  skills TEXT NOT NULL,
  experience TEXT NOT NULL,
  linkedin_url TEXT,
  portfolio_url TEXT,
  resume_filename TEXT,
  resume_mime TEXT,
  resume_base64 TEXT,
  cover_letter TEXT NOT NULL,
  consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Application Received',
  private_notes TEXT,
  interview_at TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_career_apps_email_pos ON career_applications (email, position);
