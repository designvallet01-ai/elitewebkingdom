// Serverless Authorized Signature Management Endpoint
// Enforces admin RBAC, validates PNG/JPG/JPEG uploads, records immutable audit logs.

import { verifyAdminSession, hasAdminPermission } from './admin-gateway.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jgvgqgbhzadxvcolgvly.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';

const ALLOWED_SIG_MIME = new Set(['image/png', 'image/jpeg', 'image/jpg']);

export function validateSignatureUpload({ fileName, mimeType, dataUrl }) {
  if (!dataUrl) return { ok: true }; // Metadata-only update or deleted signature
  const cleanMime = String(mimeType || '').toLowerCase();
  const cleanName = String(fileName || 'signature.png').toLowerCase();
  if (!ALLOWED_SIG_MIME.has(cleanMime) || !/\.(png|jpe?g)$/i.test(cleanName)) {
    return { ok: false, error: 'Invalid file type. Only PNG, JPG, and JPEG signature images are permitted.' };
  }
  if (!/^data:image\/(png|jpeg|jpg);base64,[A-Za-z0-9+/=]+$/.test(String(dataUrl))) {
    return { ok: false, error: 'Invalid image payload encoding.' };
  }
  if (String(dataUrl).length > 2100000) {
    return { ok: false, error: 'Signature image exceeds 1.5 MB size limit.' };
  }
  return { ok: true };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const actor = await verifyAdminSession(req);
  if (!actor || !hasAdminPermission(actor.role, 'certificates', 'edit')) {
    return res.status(401).json({ error: 'Unauthorized: authorized administrator session required.' });
  }

  const { action = 'save', signatories, fileName, mimeType, dataUrl, summary = 'Updated authorized signatory' } = req.body || {};
  if (!Array.isArray(signatories)) {
    return res.status(400).json({ error: 'Invalid signatories payload.' });
  }

  if (action === 'upload' || dataUrl) {
    const check = validateSignatureUpload({ fileName, mimeType, dataUrl });
    if (!check.ok) {
      return res.status(400).json({ error: check.error });
    }
  }

  try {
    const saveRes = await fetch(`${SUPABASE_URL}/rest/v1/compiler_telemetry`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({
        session_id: 'ELITE_CERT_SIGNATORIES',
        user_id: actor.id,
        user_name: actor.email,
        language: 'json',
        status: 'SAVED',
        line_count: signatories.length,
        error_message: JSON.stringify(signatories)
      })
    });

    if (!saveRes.ok) {
      return res.status(502).json({ error: 'Failed to persist authorized signatories.' });
    }

    await fetch(`${SUPABASE_URL}/rest/v1/compiler_telemetry`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({
        session_id: 'ELITE_ADMIN_AUDIT_LOG',
        user_id: actor.id,
        user_name: actor.email,
        language: 'json',
        status: 'AUDIT',
        line_count: 1,
        error_message: JSON.stringify({
          actorId: actor.email,
          actorRole: actor.role,
          action: action === 'delete' ? 'delete' : 'edit',
          entityType: 'authorized_signatories',
          entityId: 'signatories',
          summary,
          timestamp: new Date().toISOString()
        })
      })
    }).catch(() => {});

    return res.status(200).json({ ok: true, count: signatories.length });
  } catch {
    return res.status(500).json({ error: 'Server error while saving signature.' });
  }
}
