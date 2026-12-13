-- Elite Web Kingdom — Phase 10: AI Assistant & Smart Lead Conversion Schema
-- Run in Supabase SQL Editor if migrating from compiler_telemetry JSON storage to dedicated tables.

CREATE TABLE IF NOT EXISTS public.ai_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enabled BOOLEAN NOT NULL DEFAULT true,
  provider TEXT NOT NULL DEFAULT 'gemini',
  model TEXT NOT NULL DEFAULT 'gemini-2.0-flash',
  api_key_configured BOOLEAN NOT NULL DEFAULT false,
  system_instructions TEXT NOT NULL DEFAULT '',
  fallback_message TEXT NOT NULL DEFAULT 'Our live AI model is currently unavailable, so I am answering from Elite Web Kingdom''s verified knowledge base.',
  suggested_questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  max_context_messages INTEGER NOT NULL DEFAULT 12,
  retention_days INTEGER NOT NULL DEFAULT 30,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL UNIQUE,
  visitor_consent BOOLEAN NOT NULL DEFAULT false,
  language_detected TEXT NOT NULL DEFAULT 'en',
  outcome TEXT NOT NULL DEFAULT 'active',
  enquiry_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  source_citations JSONB NOT NULL DEFAULT '[]'::jsonb,
  intent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES public.ai_conversations(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  topic TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_session ON public.ai_conversations(session_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_outcome ON public.ai_conversations(outcome);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conv_created ON public.ai_messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_analytics_event_type ON public.ai_analytics_events(event_type, created_at);

ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_analytics_events ENABLE ROW LEVEL SECURITY;
