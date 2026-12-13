// Serverless Enterprise Admin Gateway with Server-Side RBAC & Audit Logging (Phase 09)
// Never trusts client-side role checks alone; enforces permissions, blocks hackathon promos, and protects audit logs.

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jgvgqgbhzadxvcolgvly.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';

export const DEFAULT_RBAC_MATRIX = {
  'Super Admin':          { view: true, create: true, edit: true, delete: true, publish: true, approve: true, export: true, manage_users: true, manage_settings: true, modules: ['*'] },
  'Administrator':        { view: true, create: true, edit: true, delete: true, publish: true, approve: true, export: true, manage_users: true, manage_settings: true, modules: ['*'] },
  'Content Editor':       { view: true, create: true, edit: true, delete: false, publish: true, approve: false, export: false, manage_users: false, manage_settings: false, modules: ['cms', 'media', 'services', 'products', 'portfolio', 'about'] },
  'Recruitment Manager':  { view: true, create: true, edit: true, delete: false, publish: true, approve: true, export: true, manage_users: false, manage_settings: false, modules: ['careers'] },
  'Project Manager':      { view: true, create: true, edit: true, delete: false, publish: true, approve: true, export: true, manage_users: false, manage_settings: false, modules: ['projects', 'client-portal', 'enquiries'] },
  'Support Manager':      { view: true, create: true, edit: true, delete: false, publish: false, approve: false, export: true, manage_users: false, manage_settings: false, modules: ['support', 'client-portal', 'enquiries', 'ai'] },
  'Finance Manager':      { view: true, create: true, edit: true, delete: false, publish: true, approve: true, export: true, manage_users: false, manage_settings: false, modules: ['finance', 'invoices'] }
};

export function hasAdminPermission(roleName, moduleKey, actionKey, matrix = DEFAULT_RBAC_MATRIX) {
  const role = matrix[roleName];
  if (!role) return false;
  if (!role[actionKey]) return false;
  const mods = role.modules || [];
  return mods.includes('*') || mods.includes(moduleKey);
}

const ALLOWED_MEDIA_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

export async function verifyAdminSession(req) {
  const authHeader = req.headers?.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
    });
    if (!res.ok) return null;
    const user = await res.json();
    if (!user || !user.email) return null;
    // Check user role from metadata (never allow privilege escalation via request body)
    const role = user.user_metadata?.admin_role || (user.user_metadata?.role === 'super_admin' ? 'Super Admin' : null);
    if (!role || !DEFAULT_RBAC_MATRIX[role]) return null;
    return { id: user.id, email: user.email, role };
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  const actor = await verifyAdminSession(req);
  if (!actor) {
    return res.status(401).json({ error: 'Unauthorized: valid authenticated administrator session required.' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { module: moduleKey, action: actionKey, sessionKey, payload, entityId = 'catalog', summary = '' } = req.body || {};

  // Prevent editing or deleting audit logs by anyone
  if (moduleKey === 'audit' && (actionKey === 'edit' || actionKey === 'delete')) {
    return res.status(403).json({ error: 'Forbidden: audit logs are immutable.' });
  }

  if (!hasAdminPermission(actor.role, moduleKey, actionKey)) {
    return res.status(403).json({ error: `Forbidden: role "${actor.role}" lacks "${actionKey}" permission on "${moduleKey}".` });
  }

  // Never persist plaintext AI API keys in telemetry/database JSON payloads
  let sanitizedPayload = payload;
  if (moduleKey === 'ai' && payload && typeof payload === 'object') {
    const { apiKey, ...safeRest } = payload;
    sanitizedPayload = {
      ...safeRest,
      hasApiKey: Boolean(apiKey && String(apiKey).trim()) || Boolean(payload.hasApiKey)
    };
  }

  // Guard against accidental restoration of removed Hackathon 2026 promotions
  const serialized = JSON.stringify(sanitizedPayload || '');
  if (/national hackathon 2026|hackathon\.html|₹\s*1,?299/i.test(serialized)) {
    return res.status(400).json({ error: 'Blocked: Hackathon 2026 promotional content is permanently removed.' });
  }

  // Validate media uploads if module === 'media'
  if (moduleKey === 'media' && actionKey === 'create') {
    const mime = String(payload?.mimeType || '');
    const name = String(payload?.fileName || '');
    if (!ALLOWED_MEDIA_MIME.has(mime) || !/\.(jpe?g|png|webp|pdf)$/i.test(name)) {
      return res.status(400).json({ error: 'Invalid file type. Only JPG, PNG, WEBP, and PDF files are permitted.' });
    }
    if (String(payload?.dataUrl || '').length > 2900000) {
      return res.status(400).json({ error: 'Media file exceeds 2 MB limit.' });
    }
  }

  // Validate finance paid status requires verified payment reference
  if (moduleKey === 'finance' && payload?.paymentStatus === 'Paid' && !String(payload?.paymentRef || '').trim()) {
    return res.status(400).json({ error: 'Verified payment reference is required before marking an invoice as Paid.' });
  }

  try {
    if (sessionKey) {
      const saveRes = await fetch(`${SUPABASE_URL}/rest/v1/compiler_telemetry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({
          session_id: String(sessionKey).slice(0, 120),
          user_id: actor.id,
          user_name: actor.email,
          language: 'json',
          status: 'PUBLISHED',
          line_count: 1,
          error_message: serialized
        })
      });
      if (!saveRes.ok) {
        return res.status(502).json({ error: 'Database persistence failed.' });
      }
    }

    // Append immutable audit log entry (never store tokens/passwords)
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
        language: 'audit',
        status: actionKey.toUpperCase(),
        line_count: 1,
        error_message: JSON.stringify({
          actorId: actor.email,
          actorRole: actor.role,
          action: actionKey,
          entityType: moduleKey,
          entityId: String(entityId),
          summary: String(summary || `${actionKey} on ${moduleKey}`).slice(0, 240),
          timestamp: new Date().toISOString()
        })
      })
    });

    return res.status(200).json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Internal server error in admin gateway.' });
  }
}
