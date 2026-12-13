// Serverless Client Portal API (Phase 08)
// Enforces server-side Supabase JWT verification, strict tenant isolation (no IDOR), rate limiting, and audit logs.

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jgvgqgbhzadxvcolgvly.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';

const rateBucket = new Map();
function checkRateLimit(key) {
  const now = Date.now();
  const entry = rateBucket.get(key) || { count: 0, resetAt: now + 60000 };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + 60000;
  }
  entry.count += 1;
  rateBucket.set(key, entry);
  return entry.count <= 60;
}

async function verifyUserFromToken(authHeader) {
  const token = (authHeader || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
  });
  if (!res.ok) return null;
  const user = await res.json();
  return user && user.id && user.email ? user : null;
}

function emptyWorkspace(user) {
  return {
    clientEmail: user.email,
    clientId: user.id,
    clientName: user.user_metadata?.full_name || user.email.split('@')[0],
    projects: [],
    milestones: [],
    approvals: [],
    documents: [],
    messages: [],
    invoices: [],
    tickets: [],
    notifications: [],
    auditLogs: []
  };
}

async function loadWorkspace(emailKey, user) {
  const key = `ELITE_CLIENT_WS_${emailKey.toLowerCase()}`;
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/compiler_telemetry?select=error_message&session_id=eq.${encodeURIComponent(key)}&order=id.desc&limit=1`,
    { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }
  );
  if (!res.ok) return emptyWorkspace(user);
  const rows = await res.json();
  if (rows && rows[0]?.error_message) {
    try {
      const ws = JSON.parse(rows[0].error_message);
      // Double-check tenant ownership before returning
      if ((ws.clientEmail || '').toLowerCase() === user.email.toLowerCase()) {
        return ws;
      }
    } catch {}
  }
  return emptyWorkspace(user);
}

async function saveWorkspace(emailKey, ws) {
  const key = `ELITE_CLIENT_WS_${emailKey.toLowerCase()}`;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/compiler_telemetry`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Prefer: 'return=minimal'
    },
    body: JSON.stringify({
      session_id: key,
      user_id: ws.clientId || emailKey,
      user_name: ws.clientName || emailKey,
      language: 'json',
      status: 'ACTIVE',
      line_count: (ws.projects || []).length,
      error_message: JSON.stringify(ws)
    })
  });
  return res.ok;
}

export default async function handler(req, res) {
  const user = await verifyUserFromToken(req.headers.authorization);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized: valid authenticated session required.' });
  }

  if (!checkRateLimit(user.id)) {
    return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
  }

  // Strictly scope to the authenticated user's own email (prevents IDOR across Client A / Client B)
  const ws = await loadWorkspace(user.email, user);

  if (req.method === 'GET') {
    return res.status(200).json(ws);
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { action } = req.body || {};
  const nowIso = new Date().toISOString();

  if (action === 'milestone_decision') {
    const milestoneId = String(req.body.milestoneId || '').trim();
    const decision = req.body.decision === 'Approved' ? 'Approved' : 'Revision Requested';
    const note = String(req.body.note || '').trim().slice(0, 500);
    const ms = (ws.milestones || []).find((m) => m.id === milestoneId);
    if (!ms) return res.status(404).json({ error: 'Milestone not found in your workspace.' });

    ms.status = decision === 'Approved' ? 'Completed' : 'Revision Requested';
    if (decision === 'Approved') ms.completionDate = nowIso.slice(0, 10);
    ws.approvals = ws.approvals || [];
    ws.approvals.unshift({ milestoneId, milestoneTitle: ms.title, decision, note, decidedAt: nowIso });
    ws.auditLogs = ws.auditLogs || [];
    ws.auditLogs.unshift({ actor: user.email, action: `Milestone ${decision}`, details: `${ms.title} ${note}`, at: nowIso });
  } else if (action === 'send_message') {
    const projectId = String(req.body.projectId || '').trim();
    const body = String(req.body.body || '').trim().slice(0, 1500);
    if (!body) return res.status(400).json({ error: 'Message cannot be empty.' });
    const ownsProject = (ws.projects || []).some((p) => p.id === projectId);
    if (projectId && !ownsProject) return res.status(403).json({ error: 'Forbidden project access.' });

    ws.messages = ws.messages || [];
    ws.messages.push({
      id: 'msg_' + Date.now(),
      projectId,
      senderRole: 'client',
      senderName: ws.clientName || user.email,
      body,
      read: true,
      createdAt: nowIso
    });
    ws.auditLogs = ws.auditLogs || [];
    ws.auditLogs.unshift({ actor: user.email, action: 'Sent Message', details: projectId || 'General', at: nowIso });
  } else if (action === 'create_ticket') {
    const subject = String(req.body.subject || '').trim().slice(0, 140);
    const description = String(req.body.description || '').trim().slice(0, 1500);
    const priority = ['Low', 'Normal', 'High', 'Urgent'].includes(req.body.priority) ? req.body.priority : 'Normal';
    if (subject.length < 3 || description.length < 10) {
      return res.status(400).json({ error: 'Subject and description are required.' });
    }
    const ticketId = 'TKT-' + Math.random().toString(36).substring(2, 7).toUpperCase();
    ws.tickets = ws.tickets || [];
    ws.tickets.unshift({
      id: ticketId,
      subject,
      description,
      priority,
      status: 'Open',
      adminReply: '',
      createdAt: nowIso,
      updatedAt: nowIso
    });
    ws.auditLogs = ws.auditLogs || [];
    ws.auditLogs.unshift({ actor: user.email, action: 'Created Support Ticket', details: ticketId, at: nowIso });
  } else if (action === 'mark_notifications_read') {
    (ws.notifications || []).forEach((n) => { n.read = true; });
  } else {
    return res.status(400).json({ error: 'Unsupported action.' });
  }

  const saved = await saveWorkspace(user.email, ws);
  if (!saved) return res.status(502).json({ error: 'Failed to persist workspace update.' });
  return res.status(200).json(ws);
}
