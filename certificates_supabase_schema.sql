-- =================================================================
-- ELITE WEB KINGDOM - ENTERPRISE CERTIFICATE PLATFORM MIGRATION
-- Preserves all existing public.certificates records safely.
-- =================================================================

-- 1. EXTEND EXISTING CERTIFICATES TABLE (Reversible, non-destructive)
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS recipient_email TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS recipient_whatsapp TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS program_name TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS completion_date DATE;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS expiry_date DATE;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS grade_or_marks TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS template_id TEXT NOT NULL DEFAULT 'achievement';
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS verification_token TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS verification_url TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS pdf_storage_path TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS whatsapp_status TEXT NOT NULL DEFAULT 'Pending';
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS issued_by TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS signature_image TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS signatory_id TEXT;
ALTER TABLE public.certificates ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

CREATE TABLE IF NOT EXISTS public.authorized_signatories (
  id TEXT PRIMARY KEY,
  signatory_name TEXT NOT NULL,
  designation TEXT NOT NULL,
  organization_name TEXT NOT NULL DEFAULT 'Elite Web Kingdom',
  signature_data_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.authorized_signatories ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_certificates_status ON public.certificates (status);
CREATE INDEX IF NOT EXISTS idx_certificates_token ON public.certificates (verification_token);

-- 2. CERTIFICATE TEMPLATES
CREATE TABLE IF NOT EXISTS public.certificate_templates (
  id TEXT PRIMARY KEY,
  template_name TEXT NOT NULL,
  certificate_type TEXT NOT NULL,
  design_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  signature_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. WHATSAPP / DELIVERY LOGS
CREATE TABLE IF NOT EXISTS public.certificate_delivery_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_id TEXT NOT NULL REFERENCES public.certificates(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'whatsapp',
  recipient TEXT NOT NULL,
  message_status TEXT NOT NULL,
  provider_message_id TEXT,
  error_message TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  delivered_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_cert_delivery_cert ON public.certificate_delivery_logs (certificate_id, sent_at DESC);

-- 4. CERTIFICATE AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.certificate_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_id TEXT NOT NULL,
  action TEXT NOT NULL,
  performed_by TEXT NOT NULL,
  previous_data JSONB,
  new_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cert_audit_cert ON public.certificate_audit_logs (certificate_id, created_at DESC);

ALTER TABLE public.certificate_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_delivery_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificate_audit_logs ENABLE ROW LEVEL SECURITY;
