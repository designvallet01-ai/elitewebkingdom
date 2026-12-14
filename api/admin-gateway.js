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
const IDE_MASTER_PASSCODE = process.env.IDE_MASTER_PASSCODE || '31012007';
const VALID_IDE_STATES = new Set(['available', 'coming_soon', 'maintenance', 'unreleased', 'disabled']);

export const DEFAULT_IDE_RELEASE_CONFIG = {
  version: '2.0.0',
  channel: 'Stable',
  releaseDate: '2026-12-05',
  globalEnabled: false,
  releaseNotes: [
    'Offline multi-language execution with bundled GCC, Clang, and Python 3.12 toolchains.',
    'Interactive terminal with real-time stdin/stdout streaming.',
    'AI-assisted error diagnostics and syntax-highlighted editor.',
    'Dedicated builds for macOS Apple Silicon (ARM64), macOS Intel (x86_64), and Windows 64-bit.'
  ],
  systemRequirements: {
    macOS: 'macOS 12 Monterey or later • 4 GB RAM minimum (8 GB recommended) • 500 MB free disk space',
    windows: 'Windows 10 / 11 (64-bit) • 4 GB RAM minimum (8 GB recommended) • 600 MB free disk space'
  },
  platforms: {
    macSilicon: {
      label: 'macOS – Apple Silicon',
      arch: 'ARM64',
      compatibility: 'M1 / M2 / M3 / M4',
      packageType: 'DMG',
      packageName: 'Elite-IDE-Offline-v2-Mac-arm64.dmg',
      sizeMB: 129,
      sizeLabel: '129 MB',
      status: 'coming_soon',
      url: 'https://drive.google.com/file/d/1HHg0ijV4BMLsN_atavtkZCrT-NLZVGuh/view?usp=sharing'
    },
    macIntel: {
      label: 'macOS – Intel',
      arch: 'x86_64',
      compatibility: 'Intel-based Macs',
      packageType: 'DMG',
      packageName: 'Elite-IDE-Offline-v2-Mac-x64.dmg',
      sizeMB: 133,
      sizeLabel: '133 MB',
      status: 'coming_soon',
      url: 'https://drive.google.com/file/d/1ol5eKh5YhuuE5pnlPvINatzheL5MvYJ2/view?usp=sharing'
    },
    windows: {
      label: 'Windows – 64-bit',
      arch: 'x86_64',
      compatibility: 'Windows 10 / 11',
      packageType: 'EXE',
      packageName: 'Elite-IDE-Offline-v2-Portable.exe',
      sizeMB: 172,
      sizeLabel: '172 MB',
      status: 'coming_soon',
      url: 'https://drive.google.com/file/d/1xly6T4cxvWRYf6pZ62ZA6-_q3QQNVHpQ/view?usp=sharing'
    }
  }
};

function isSafePublicIdeUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!/^https:\/\//i.test(trimmed)) return false;
  if (/file:\/\/|\/Users\/|\/var\/|\/etc\/|C:\\|localhost|127\.0\.0\.1/i.test(trimmed)) return false;
  return true;
}

function parseIdeReleaseRecord(record) {
  const base = JSON.parse(JSON.stringify(DEFAULT_IDE_RELEASE_CONFIG));
  if (!record) return base;
  const isLegacyLive =
    (record.system_name === 'OFFICIAL_LIVE' || record.status === 'LIVE' || record.status === 'ACTIVE_LIVE') &&
    record.status !== 'COMING_SOON' &&
    record.system_name !== 'DRAFT';
  base.globalEnabled = isLegacyLive;
  base.updatedAt = record.created_at || null;

  const rawJson =
    record.error_message && record.error_message.trim().startsWith('{')
      ? record.error_message
      : record.code_snippet && record.code_snippet.trim().startsWith('{')
        ? record.code_snippet
        : null;

  if (rawJson) {
    try {
      const cfg = JSON.parse(rawJson);
      if (cfg.version) base.version = String(cfg.version).slice(0, 32);
      if (cfg.channel) base.channel = String(cfg.channel).slice(0, 32);
      if (cfg.releaseDate) base.releaseDate = String(cfg.releaseDate).slice(0, 32);
      if (typeof cfg.globalEnabled === 'boolean') base.globalEnabled = cfg.globalEnabled;
      if (Array.isArray(cfg.releaseNotes) && cfg.releaseNotes.length) {
        base.releaseNotes = cfg.releaseNotes.map((n) => String(n).slice(0, 280));
      }
      if (cfg.systemRequirements && typeof cfg.systemRequirements === 'object') {
        if (cfg.systemRequirements.macOS) base.systemRequirements.macOS = String(cfg.systemRequirements.macOS).slice(0, 240);
        if (cfg.systemRequirements.windows) base.systemRequirements.windows = String(cfg.systemRequirements.windows).slice(0, 240);
      }
      ['macSilicon', 'macIntel', 'windows'].forEach((key) => {
        if (cfg.platforms && cfg.platforms[key]) {
          const p = cfg.platforms[key];
          if (VALID_IDE_STATES.has(p.status)) base.platforms[key].status = p.status;
          if (p.sizeLabel) base.platforms[key].sizeLabel = String(p.sizeLabel).slice(0, 32);
          if (typeof p.sizeMB === 'number' && p.sizeMB > 0) base.platforms[key].sizeMB = p.sizeMB;
          if (p.packageName) base.platforms[key].packageName = String(p.packageName).slice(0, 120);
          if (isSafePublicIdeUrl(p.url)) base.platforms[key].url = p.url.trim();
        } else {
          if (isSafePublicIdeUrl(cfg[key])) base.platforms[key].url = cfg[key].trim();
          base.platforms[key].status = base.globalEnabled ? 'available' : 'coming_soon';
        }
      });
    } catch {}
  } else {
    ['macSilicon', 'macIntel', 'windows'].forEach((key) => {
      base.platforms[key].status = base.globalEnabled ? 'available' : 'coming_soon';
    });
  }
  return base;
}

function sanitizeIdeReleaseForPublic(release) {
  const clean = JSON.parse(JSON.stringify(release));
  Object.keys(clean.platforms).forEach((key) => {
    const p = clean.platforms[key];
    if (!clean.globalEnabled || p.status !== 'available' || !isSafePublicIdeUrl(p.url)) {
      p.url = null;
    }
    if (!clean.globalEnabled && p.status === 'available') {
      p.status = 'disabled';
    }
  });
  return clean;
}

async function handleIdeReleaseRequest(req, res) {
  if (req.method === 'GET') {
    try {
      const includeHistory = req.query?.history === '1';
      const isAdmin = includeHistory ? Boolean(await verifyAdminSession(req)) : false;
      const limit = isAdmin ? 20 : 1;
      const sbRes = await fetch(
        `${SUPABASE_URL}/rest/v1/compiler_telemetry?session_id=eq.ELITE_IDE_LAUNCH_STATUS&order=id.desc&limit=${limit}`,
        { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }
      );
      if (!sbRes.ok) {
        return res.status(200).json({ ok: true, release: sanitizeIdeReleaseForPublic(DEFAULT_IDE_RELEASE_CONFIG), history: [] });
      }
      const rows = await sbRes.json();
      const latest = rows && rows.length ? parseIdeReleaseRecord(rows[0]) : DEFAULT_IDE_RELEASE_CONFIG;
      const response = { ok: true, release: isAdmin ? latest : sanitizeIdeReleaseForPublic(latest) };
      if (isAdmin) {
        response.history = (rows || []).map((r) => {
          const parsed = parseIdeReleaseRecord(r);
          return {
            id: r.id,
            createdAt: r.created_at,
            authorizedBy: r.user_name || 'Founder Admin',
            version: parsed.version,
            channel: parsed.channel,
            globalEnabled: parsed.globalEnabled,
            status: r.status || (parsed.globalEnabled ? 'LIVE' : 'COMING_SOON'),
            platforms: Object.fromEntries(Object.entries(parsed.platforms).map(([k, v]) => [k, v.status]))
          };
        });
      }
      return res.status(200).json(response);
    } catch {
      return res.status(500).json({ error: 'Unable to load release status.' });
    }
  }

  if (req.method === 'POST') {
    const { passcode, release } = req.body || {};
    const actor = await verifyAdminSession(req);
    const hasPasscode = typeof passcode === 'string' && passcode.trim() === IDE_MASTER_PASSCODE;
    if (!actor && !hasPasscode) {
      return res.status(401).json({ error: 'Unauthorized: valid Founder Admin session or Master Passcode required.' });
    }
    if (!release || typeof release !== 'object') {
      return res.status(400).json({ error: 'Invalid release payload.' });
    }
    const validated = JSON.parse(JSON.stringify(DEFAULT_IDE_RELEASE_CONFIG));
    validated.version = String(release.version || '2.0.0').trim().slice(0, 32) || '2.0.0';
    validated.channel = String(release.channel || 'Stable').trim().slice(0, 32) || 'Stable';
    validated.releaseDate = String(release.releaseDate || new Date().toISOString().slice(0, 10)).trim().slice(0, 32);
    validated.globalEnabled = Boolean(release.globalEnabled);
    if (Array.isArray(release.releaseNotes)) {
      validated.releaseNotes = release.releaseNotes.map((l) => String(l).trim()).filter(Boolean).slice(0, 15);
    }
    if (release.systemRequirements && typeof release.systemRequirements === 'object') {
      if (release.systemRequirements.macOS) validated.systemRequirements.macOS = String(release.systemRequirements.macOS).trim().slice(0, 240);
      if (release.systemRequirements.windows) validated.systemRequirements.windows = String(release.systemRequirements.windows).trim().slice(0, 240);
    }
    for (const key of ['macSilicon', 'macIntel', 'windows']) {
      const incoming = release.platforms?.[key] || {};
      const target = validated.platforms[key];
      target.status = VALID_IDE_STATES.has(incoming.status) ? incoming.status : (validated.globalEnabled ? 'available' : 'coming_soon');
      if (incoming.sizeLabel) target.sizeLabel = String(incoming.sizeLabel).trim().slice(0, 32);
      if (typeof incoming.sizeMB === 'number' && incoming.sizeMB > 0) target.sizeMB = Math.round(incoming.sizeMB);
      if (incoming.packageName) target.packageName = String(incoming.packageName).trim().slice(0, 120);
      if (incoming.url && String(incoming.url).trim()) {
        if (!isSafePublicIdeUrl(incoming.url)) {
          return res.status(400).json({ error: `Invalid download URL for ${target.label}. Must be a public https:// URL (local or private paths are blocked).` });
        }
        target.url = String(incoming.url).trim();
      } else if (target.status === 'available' && validated.globalEnabled && !isSafePublicIdeUrl(target.url)) {
        return res.status(400).json({ error: `A valid https:// download URL is required to activate ${target.label}.` });
      }
    }

    const serialized = JSON.stringify({
      ...validated,
      macSilicon: validated.platforms.macSilicon.url,
      macIntel: validated.platforms.macIntel.url,
      windows: validated.platforms.windows.url
    });

    try {
      const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/compiler_telemetry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Prefer: 'return=representation'
        },
        body: JSON.stringify({
          session_id: 'ELITE_IDE_LAUNCH_STATUS',
          user_id: actor?.id || 'SYSTEM_ADMIN_LAUNCH_CONTROL',
          user_name: actor?.email || 'FOUNDER_ADMIN',
          college_name: `v${validated.version} (${validated.channel})`,
          language: 'desktop_release',
          system_name: validated.globalEnabled ? 'OFFICIAL_LIVE' : 'DRAFT',
          status: validated.globalEnabled ? 'LIVE' : 'COMING_SOON',
          code_snippet: validated.platforms.macSilicon.url || '',
          error_message: serialized,
          created_at: new Date().toISOString()
        })
      });
      if (!insertRes.ok) {
        return res.status(502).json({ error: 'Failed to persist release state.' });
      }
      return res.status(200).json({ ok: true, release: sanitizeIdeReleaseForPublic(validated) });
    } catch {
      return res.status(500).json({ error: 'Server error while publishing release.' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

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
  if (req.query?.resource === 'ide-release' || (req.url && req.url.includes('ide-release'))) {
    return handleIdeReleaseRequest(req, res);
  }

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
