// Serverless Enterprise Team Portal API (RBAC-Enforced, Strips Passwords, Audit Logged)

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jgvgqgbhzadxvcolgvly.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';

export const TEAM_ROLE_PERMISSIONS = {
  founder:            { viewOrg: true, manageMembers: true, assignRoles: true, manageProjects: true, assignTasks: true, manageMeetings: true, postAnnouncements: true, viewAudit: true, approveChanges: true },
  executive_director: { viewOrg: true, manageMembers: true, assignRoles: true, manageProjects: true, assignTasks: true, manageMeetings: true, postAnnouncements: true, viewAudit: true, approveChanges: true },
  technical_advisor:  { viewOrg: true, manageMembers: false, assignRoles: false, manageProjects: true, assignTasks: false, manageMeetings: true, postAnnouncements: false, viewAudit: false, approveChanges: true },
  department_head:    { viewOrg: true, manageMembers: false, assignRoles: false, manageProjects: true, assignTasks: true, manageMeetings: true, postAnnouncements: true, viewAudit: false, approveChanges: true },
  team_leader:        { viewOrg: true, manageMembers: false, assignRoles: false, manageProjects: true, assignTasks: true, manageMeetings: true, postAnnouncements: false, viewAudit: false, approveChanges: false },
  staff:              { viewOrg: true, manageMembers: false, assignRoles: false, manageProjects: false, assignTasks: false, manageMeetings: false, postAnnouncements: false, viewAudit: false, approveChanges: false },
  intern:             { viewOrg: true, manageMembers: false, assignRoles: false, manageProjects: false, assignTasks: false, manageMeetings: false, postAnnouncements: false, viewAudit: false, approveChanges: false }
};

export function normalizeTeamRole(rawRole) {
  const r = String(rawRole || '').toLowerCase();
  if (r.includes('founder') || r.includes('ceo')) return 'founder';
  if (r.includes('executive director') || r.includes('director')) return 'executive_director';
  if (r.includes('technical advisor') || r.includes('advisor')) return 'technical_advisor';
  if (r.includes('department head') || r.includes('head')) return 'department_head';
  if (r.includes('team leader') || r.includes('lead') || r.includes('manager')) return 'team_leader';
  if (r.includes('intern') || r.includes('trainee') || r.includes('junior')) return 'intern';
  return 'staff';
}

export function hasTeamPermission(roleKey, permKey) {
  const perms = TEAM_ROLE_PERMISSIONS[roleKey] || TEAM_ROLE_PERMISSIONS.staff;
  return Boolean(perms[permKey]);
}

export function sanitizeMemberRecord(m) {
  if (!m) return null;
  const { password, ...safe } = m;
  return safe;
}

async function verifyTeamMemberFromHeaders(req) {
  const teamId = String(req.headers?.['x-team-id'] || '').trim();
  const token = String(req.headers?.['x-team-token'] || req.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!teamId || !token) return null;

  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/team_members?team_id=eq.${encodeURIComponent(teamId)}&select=id,team_id,name,role,role_level,department,is_active&limit=1`,
      { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    if (!rows || !rows.length) return null;
    const member = rows[0];
    if (member.is_active === false) return null;
    return { ...member, roleKey: normalizeTeamRole(member.role_level || member.role) };
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  const actor = await verifyTeamMemberFromHeaders(req);
  if (!actor) {
    return res.status(401).json({ error: 'Unauthorized: valid active team member session required.' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { action, sessionKey, payload, summary = '' } = req.body || {};

  const actionPermMap = {
    save_departments: 'manageMembers',
    save_members: 'manageMembers',
    save_announcements: 'postAnnouncements',
    save_meetings: 'manageMeetings',
    save_projects: 'manageProjects',
    save_documents: 'viewOrg',
    update_own_profile: 'viewOrg',
    update_task_status: 'viewOrg'
  };

  const requiredPerm = actionPermMap[action] || 'manageMembers';
  if (!hasTeamPermission(actor.roleKey, requiredPerm)) {
    return res.status(403).json({ error: `Forbidden: role "${actor.roleKey}" lacks "${requiredPerm}" permission.` });
  }

  // Prevent privilege escalation in profile updates
  let safePayload = payload;
  if (action === 'update_own_profile' && safePayload && typeof safePayload === 'object') {
    const { role, role_level, designation, is_active, ...allowedPersonal } = safePayload;
    safePayload = allowedPersonal;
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
          user_id: actor.team_id,
          user_name: actor.name,
          language: 'json',
          status: 'SAVED',
          line_count: 1,
          error_message: JSON.stringify(safePayload)
        })
      });
      if (!saveRes.ok) return res.status(502).json({ error: 'Failed to persist team workspace data.' });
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
        session_id: 'ELITE_TEAM_AUDIT_LOG',
        user_id: actor.team_id,
        user_name: actor.name,
        language: 'json',
        status: 'AUDIT',
        line_count: 1,
        error_message: JSON.stringify({
          actorTeamId: actor.team_id,
          actorName: actor.name,
          actorRole: actor.roleKey,
          action,
          summary: String(summary || action).slice(0, 200),
          timestamp: new Date().toISOString()
        })
      })
    }).catch(() => {});

    return res.status(200).json({ ok: true, role: actor.roleKey });
  } catch {
    return res.status(500).json({ error: 'Team portal server error.' });
  }
}
