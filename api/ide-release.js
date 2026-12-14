// Elite IDE Offline Studio — Release & Founder Launch Control API
// Validates release payloads, masks unreleased/disabled download URLs from public responses,
// and persists versioned release history to Supabase compiler_telemetry.

import { verifyAdminSession } from './admin-gateway.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jgvgqgbhzadxvcolgvly.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';
const MASTER_PASSCODE = process.env.IDE_MASTER_PASSCODE || '31012007';

const VALID_STATES = new Set(['available', 'coming_soon', 'maintenance', 'unreleased', 'disabled']);

export const DEFAULT_RELEASE_CONFIG = {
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

function isSafePublicUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!/^https:\/\//i.test(trimmed)) return false;
  // Never allow local/private filesystem paths
  if (/file:\/\/|\/Users\/|\/var\/|\/etc\/|C:\\|localhost|127\.0\.0\.1/i.test(trimmed)) return false;
  return true;
}

function parseReleaseRecord(record) {
  const base = JSON.parse(JSON.stringify(DEFAULT_RELEASE_CONFIG));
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

      // Support both structured `platforms` and legacy flat `{ macIntel, macSilicon, windows }`
      ['macSilicon', 'macIntel', 'windows'].forEach((key) => {
        if (cfg.platforms && cfg.platforms[key]) {
          const p = cfg.platforms[key];
          if (VALID_STATES.has(p.status)) base.platforms[key].status = p.status;
          if (p.sizeLabel) base.platforms[key].sizeLabel = String(p.sizeLabel).slice(0, 32);
          if (typeof p.sizeMB === 'number' && p.sizeMB > 0) base.platforms[key].sizeMB = p.sizeMB;
          if (p.packageName) base.platforms[key].packageName = String(p.packageName).slice(0, 120);
          if (isSafePublicUrl(p.url)) base.platforms[key].url = p.url.trim();
        } else {
          if (isSafePublicUrl(cfg[key])) {
            base.platforms[key].url = cfg[key].trim();
          }
          base.platforms[key].status = base.globalEnabled ? 'available' : 'coming_soon';
        }
      });
    } catch {
      // fallback to legacy status
    }
  } else {
    ['macSilicon', 'macIntel', 'windows'].forEach((key) => {
      base.platforms[key].status = base.globalEnabled ? 'available' : 'coming_soon';
    });
  }

  return base;
}

function sanitizeForPublic(release) {
  const clean = JSON.parse(JSON.stringify(release));
  Object.keys(clean.platforms).forEach((key) => {
    const p = clean.platforms[key];
    // Only expose download URL if global downloads are enabled AND platform status is 'available'
    if (!clean.globalEnabled || p.status !== 'available' || !isSafePublicUrl(p.url)) {
      p.url = null;
    }
    if (!clean.globalEnabled && p.status === 'available') {
      p.status = 'disabled';
    }
  });
  return clean;
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      const includeHistory = req.query?.history === '1';
      let isAdmin = false;
      if (includeHistory) {
        const actor = await verifyAdminSession(req);
        isAdmin = Boolean(actor);
      }

      const limit = isAdmin ? 20 : 1;
      const sbRes = await fetch(
        `${SUPABASE_URL}/rest/v1/compiler_telemetry?session_id=eq.ELITE_IDE_LAUNCH_STATUS&order=id.desc&limit=${limit}`,
        {
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`
          }
        }
      );

      if (!sbRes.ok) {
        return res.status(200).json({ ok: true, release: sanitizeForPublic(DEFAULT_RELEASE_CONFIG), history: [] });
      }

      const rows = await sbRes.json();
      const latest = rows && rows.length ? parseReleaseRecord(rows[0]) : DEFAULT_RELEASE_CONFIG;

      const response = {
        ok: true,
        release: isAdmin ? latest : sanitizeForPublic(latest)
      };

      if (isAdmin) {
        response.history = (rows || []).map((r) => {
          const parsed = parseReleaseRecord(r);
          return {
            id: r.id,
            createdAt: r.created_at,
            authorizedBy: r.user_name || 'Founder Admin',
            version: parsed.version,
            channel: parsed.channel,
            globalEnabled: parsed.globalEnabled,
            status: r.status || (parsed.globalEnabled ? 'LIVE' : 'COMING_SOON'),
            platforms: Object.fromEntries(
              Object.entries(parsed.platforms).map(([k, v]) => [k, v.status])
            )
          };
        });
      }

      return res.status(200).json(response);
    } catch (err) {
      return res.status(500).json({ error: 'Unable to load release status.' });
    }
  }

  if (req.method === 'POST') {
    const { passcode, release } = req.body || {};
    const actor = await verifyAdminSession(req);
    const hasPasscode = typeof passcode === 'string' && passcode.trim() === MASTER_PASSCODE;

    if (!actor && !hasPasscode) {
      return res.status(401).json({ error: 'Unauthorized: valid Founder Admin session or Master Passcode required.' });
    }

    if (!release || typeof release !== 'object') {
      return res.status(400).json({ error: 'Invalid release payload.' });
    }

    const validated = JSON.parse(JSON.stringify(DEFAULT_RELEASE_CONFIG));
    validated.version = String(release.version || '2.0.0').trim().slice(0, 32) || '2.0.0';
    validated.channel = String(release.channel || 'Stable').trim().slice(0, 32) || 'Stable';
    validated.releaseDate = String(release.releaseDate || new Date().toISOString().slice(0, 10)).trim().slice(0, 32);
    validated.globalEnabled = Boolean(release.globalEnabled);

    if (Array.isArray(release.releaseNotes)) {
      validated.releaseNotes = release.releaseNotes
        .map((line) => String(line).trim())
        .filter(Boolean)
        .slice(0, 15);
    }

    if (release.systemRequirements && typeof release.systemRequirements === 'object') {
      if (release.systemRequirements.macOS) {
        validated.systemRequirements.macOS = String(release.systemRequirements.macOS).trim().slice(0, 240);
      }
      if (release.systemRequirements.windows) {
        validated.systemRequirements.windows = String(release.systemRequirements.windows).trim().slice(0, 240);
      }
    }

    for (const key of ['macSilicon', 'macIntel', 'windows']) {
      const incoming = release.platforms?.[key] || {};
      const target = validated.platforms[key];
      target.status = VALID_STATES.has(incoming.status) ? incoming.status : (validated.globalEnabled ? 'available' : 'coming_soon');
      if (incoming.sizeLabel) target.sizeLabel = String(incoming.sizeLabel).trim().slice(0, 32);
      if (typeof incoming.sizeMB === 'number' && incoming.sizeMB > 0) target.sizeMB = Math.round(incoming.sizeMB);
      if (incoming.packageName) target.packageName = String(incoming.packageName).trim().slice(0, 120);

      if (incoming.url && String(incoming.url).trim()) {
        if (!isSafePublicUrl(incoming.url)) {
          return res.status(400).json({
            error: `Invalid download URL for ${target.label}. Must be a public https:// URL (local or private paths are blocked).`
          });
        }
        target.url = String(incoming.url).trim();
      } else if (target.status === 'available' && validated.globalEnabled && !isSafePublicUrl(target.url)) {
        return res.status(400).json({ error: `A valid https:// download URL is required to activate ${target.label}.` });
      }
    }

    // Compatibility fields for existing realtime listeners
    const serialized = JSON.stringify({
      ...validated,
      macSilicon: validated.platforms.macSilicon.url,
      macIntel: validated.platforms.macIntel.url,
      windows: validated.platforms.windows.url
    });

    const newSystemName = validated.globalEnabled ? 'OFFICIAL_LIVE' : 'DRAFT';
    const newStatus = validated.globalEnabled ? 'LIVE' : 'COMING_SOON';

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
          system_name: newSystemName,
          status: newStatus,
          code_snippet: validated.platforms.macSilicon.url || '',
          error_message: serialized,
          created_at: new Date().toISOString()
        })
      });

      if (!insertRes.ok) {
        const errTxt = await insertRes.text();
        return res.status(502).json({ error: 'Failed to persist release state.', detail: errTxt });
      }

      return res.status(200).json({
        ok: true,
        release: sanitizeForPublic(validated)
      });
    } catch (err) {
      return res.status(500).json({ error: 'Server error while publishing release.' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
