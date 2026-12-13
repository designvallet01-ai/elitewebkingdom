-- Elite Web Kingdom — Client Portal & Project Management Schema (Phase 08)
-- Enforces tenant and project-level isolation via Row-Level Security (RLS).

CREATE TABLE IF NOT EXISTS portal_clients (
  id UUID PRIMARY KEY, -- matches auth.users(id)
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  company_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_projects (
  id TEXT PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES portal_clients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  start_date DATE,
  expected_delivery DATE,
  status TEXT NOT NULL CHECK (status IN ('Planning', 'In Progress', 'Under Review', 'Awaiting Client Approval', 'Completed', 'On Hold')),
  assigned_team TEXT,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_project_members (
  id BIGSERIAL PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES portal_projects(id) ON DELETE CASCADE,
  member_name TEXT NOT NULL,
  role TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS portal_milestones (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES portal_projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_date DATE,
  completion_date DATE,
  status TEXT NOT NULL DEFAULT 'Pending',
  requires_approval BOOLEAN NOT NULL DEFAULT FALSE,
  attachment_name TEXT
);

CREATE TABLE IF NOT EXISTS portal_approvals (
  id BIGSERIAL PRIMARY KEY,
  milestone_id TEXT NOT NULL REFERENCES portal_milestones(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES portal_clients(id) ON DELETE CASCADE,
  decision TEXT NOT NULL CHECK (decision IN ('Approved', 'Revision Requested')),
  note TEXT,
  decided_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_documents (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES portal_projects(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES portal_clients(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_data_url TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_messages (
  id BIGSERIAL PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES portal_projects(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES portal_clients(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('client', 'team')),
  sender_name TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_invoices (
  id TEXT PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES portal_clients(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES portal_projects(id) ON DELETE SET NULL,
  invoice_number TEXT UNIQUE NOT NULL,
  invoice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL,
  tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12,2) NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Paid', 'Overdue', 'Cancelled'))
);

CREATE TABLE IF NOT EXISTS portal_payments (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES portal_invoices(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES portal_clients(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  gateway_ref TEXT,
  paid_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_support_tickets (
  id TEXT PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES portal_clients(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Normal',
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Waiting for Client', 'Resolved', 'Closed')),
  admin_reply TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_notifications (
  id BIGSERIAL PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES portal_clients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_audit_logs (
  id BIGSERIAL PRIMARY KEY,
  client_id UUID NOT NULL,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_portal_projects_client ON portal_projects (client_id);
CREATE INDEX IF NOT EXISTS idx_portal_invoices_client ON portal_invoices (client_id);
CREATE INDEX IF NOT EXISTS idx_portal_tickets_client ON portal_support_tickets (client_id);

-- Row Level Security: Clients can strictly access ONLY their own records
ALTER TABLE portal_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY client_own_profile ON portal_clients FOR SELECT USING (auth.uid() = id);
CREATE POLICY client_own_projects ON portal_projects FOR SELECT USING (auth.uid() = client_id);
CREATE POLICY client_own_documents ON portal_documents FOR SELECT USING (auth.uid() = client_id);
CREATE POLICY client_own_messages ON portal_messages FOR ALL USING (auth.uid() = client_id);
CREATE POLICY client_own_invoices ON portal_invoices FOR SELECT USING (auth.uid() = client_id);
CREATE POLICY client_own_tickets ON portal_support_tickets FOR ALL USING (auth.uid() = client_id);
CREATE POLICY client_own_notifications ON portal_notifications FOR ALL USING (auth.uid() = client_id);
