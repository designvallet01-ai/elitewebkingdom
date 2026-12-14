-- =================================================================
-- ELITE WEB KINGDOM - SUPABASE TEAM DATA DATABASE SCHEMA
-- Run this SQL in your Supabase SQL Editor (https://supabase.com/dashboard)
-- =================================================================

-- 1. TEAM MEMBERS TABLE
CREATE TABLE IF NOT EXISTS public.team_members (
    id TEXT PRIMARY KEY,
    team_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    password TEXT NOT NULL,
    avatar TEXT,
    status TEXT DEFAULT 'Online',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. TEAM TASKS TABLE
CREATE TABLE IF NOT EXISTS public.team_tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    priority TEXT DEFAULT 'Medium',
    assigned_to TEXT NOT NULL,
    assigned_by_name TEXT DEFAULT 'Admin',
    status TEXT DEFAULT 'Pending',
    due_date TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. TEAM STANDUPS TABLE
CREATE TABLE IF NOT EXISTS public.team_standups (
    id TEXT PRIMARY KEY,
    user_name TEXT NOT NULL,
    user_role TEXT,
    user_avatar TEXT,
    accomplished TEXT NOT NULL,
    next TEXT NOT NULL,
    blockers TEXT DEFAULT 'None',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. CLIENT PROJECTS TABLE
CREATE TABLE IF NOT EXISTS public.client_projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    client TEXT NOT NULL,
    progress INTEGER DEFAULT 0,
    tech TEXT,
    deadline TEXT,
    status TEXT DEFAULT 'Active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. PUBLISHED STORE ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.published_store_items (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    price TEXT DEFAULT 'Free',
    preview_url TEXT,
    download_url TEXT,
    description TEXT,
    tech_stack TEXT,
    image_url TEXT,
    badge TEXT DEFAULT 'Verified',
    status TEXT DEFAULT 'Published',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS) & Grant Permissive Access for Anon/Authenticated
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_standups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.published_store_items ENABLE ROW LEVEL SECURITY;

-- Create Policies for Anonymous & Authenticated access
DROP POLICY IF EXISTS "Allow public select team_members" ON public.team_members;
CREATE POLICY "Allow public select team_members" ON public.team_members FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public insert team_members" ON public.team_members;
CREATE POLICY "Allow public insert team_members" ON public.team_members FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public update team_members" ON public.team_members;
CREATE POLICY "Allow public update team_members" ON public.team_members FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow public delete team_members" ON public.team_members;
CREATE POLICY "Allow public delete team_members" ON public.team_members FOR DELETE USING (true);

DROP POLICY IF EXISTS "Allow public select team_tasks" ON public.team_tasks;
CREATE POLICY "Allow public select team_tasks" ON public.team_tasks FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public insert team_tasks" ON public.team_tasks;
CREATE POLICY "Allow public insert team_tasks" ON public.team_tasks FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public update team_tasks" ON public.team_tasks;
CREATE POLICY "Allow public update team_tasks" ON public.team_tasks FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow public delete team_tasks" ON public.team_tasks;
CREATE POLICY "Allow public delete team_tasks" ON public.team_tasks FOR DELETE USING (true);

DROP POLICY IF EXISTS "Allow public select team_standups" ON public.team_standups;
CREATE POLICY "Allow public select team_standups" ON public.team_standups FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public insert team_standups" ON public.team_standups;
CREATE POLICY "Allow public insert team_standups" ON public.team_standups FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public update team_standups" ON public.team_standups;
CREATE POLICY "Allow public update team_standups" ON public.team_standups FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow public delete team_standups" ON public.team_standups;
CREATE POLICY "Allow public delete team_standups" ON public.team_standups FOR DELETE USING (true);

DROP POLICY IF EXISTS "Allow public select client_projects" ON public.client_projects;
CREATE POLICY "Allow public select client_projects" ON public.client_projects FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public insert client_projects" ON public.client_projects;
CREATE POLICY "Allow public insert client_projects" ON public.client_projects FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public update client_projects" ON public.client_projects;
CREATE POLICY "Allow public update client_projects" ON public.client_projects FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow public delete client_projects" ON public.client_projects;
CREATE POLICY "Allow public delete client_projects" ON public.client_projects FOR DELETE USING (true);

DROP POLICY IF EXISTS "Allow public select published_store_items" ON public.published_store_items;
CREATE POLICY "Allow public select published_store_items" ON public.published_store_items FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public insert published_store_items" ON public.published_store_items;
CREATE POLICY "Allow public insert published_store_items" ON public.published_store_items FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public update published_store_items" ON public.published_store_items;
CREATE POLICY "Allow public update published_store_items" ON public.published_store_items FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow public delete published_store_items" ON public.published_store_items;
CREATE POLICY "Allow public delete published_store_items" ON public.published_store_items FOR DELETE USING (true);

-- 6. REAL-TIME PAGEVIEWS & VISITOR TRACKING TABLE
CREATE TABLE IF NOT EXISTS public.pageviews (
    id BIGSERIAL PRIMARY KEY,
    url TEXT NOT NULL DEFAULT '/',
    hostname TEXT NOT NULL DEFAULT 'elitewebkingdom.in',
    user_agent TEXT,
    referrer TEXT DEFAULT 'direct',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.pageviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public insert pageviews" ON public.pageviews;
CREATE POLICY "Allow public insert pageviews" ON public.pageviews FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow public select pageviews" ON public.pageviews;
CREATE POLICY "Allow public select pageviews" ON public.pageviews FOR SELECT USING (true);

-- Enable Supabase Realtime for pageviews
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.pageviews;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 7. SEED CORE EXECUTIVE LEADERSHIP
INSERT INTO public.team_members (id, team_id, name, role, phone, email, password, avatar, status)
VALUES 
  ('mem-ewk-001', 'EWK-FD-001', 'G. Gowri Narayana', 'FOUNDER & CEO', '9985369590', 'gowrinarayanaguduru@gmail.com', 'G1o2w3r4i5@', 'GN', 'Online'),
  ('mem-ewk-002', 'EWK-ED-002', 'Bathala Harika', 'EXECUTIVE DIRECTOR', '6281181593', 'harikabathala05@gmail.com', 'HarikaDirector2026@', 'BH', 'Online'),
  ('mem-ewk-003', 'EWK-TA-003', 'Beegala Ajar Asmad', 'TECHNICAL ADVISOR', '', '', 'Advisor2026@', 'BA', 'Online')
ON CONFLICT (team_id) DO UPDATE SET 
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  phone = EXCLUDED.phone,
  email = EXCLUDED.email,
  avatar = EXCLUDED.avatar;

-- 8. PHASE 12 ENTERPRISE TEAM PORTAL EXTENSIONS (NON-DESTRUCTIVE)
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS department TEXT DEFAULT 'Engineering';
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS designation TEXT;
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS role_level TEXT DEFAULT 'staff';
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS reports_to TEXT;
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS skills TEXT;
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS expertise TEXT;
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS joining_date DATE;
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS linkedin_url TEXT;
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS github_url TEXT;
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

CREATE TABLE IF NOT EXISTS public.team_departments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  head_team_id TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.team_meetings (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  meeting_date TIMESTAMPTZ NOT NULL,
  agenda TEXT,
  notes TEXT,
  participants JSONB DEFAULT '[]'::jsonb,
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.team_announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  priority TEXT DEFAULT 'Normal',
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.team_documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT DEFAULT 'General',
  file_url TEXT,
  uploaded_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.team_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_team_id TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT,
  summary TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.team_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_audit_logs ENABLE ROW LEVEL SECURITY;



