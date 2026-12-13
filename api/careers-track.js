// Serverless Application Status Tracker (Phase 07)
// Requires BOTH referenceId and matching applicant email; strips private recruiter notes and resume data.

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jgvgqgbhzadxvcolgvly.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ref = String(req.body?.referenceId || '').trim().toUpperCase();
  const email = String(req.body?.email || '').trim().toLowerCase();

  if (!ref || !email) {
    return res.status(400).json({ error: 'Both Reference ID and Email are required.' });
  }

  try {
    const dbRes = await fetch(
      `${SUPABASE_URL}/rest/v1/compiler_telemetry?select=error_message&session_id=eq.${encodeURIComponent('ELITE_CAREER_APP_' + ref)}&order=id.desc&limit=1`,
      { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }
    );
    if (!dbRes.ok) {
      return res.status(502).json({ error: 'Verification service temporarily unavailable.' });
    }
    const rows = await dbRes.json();
    if (!rows || !rows.length || !rows[0]?.error_message) {
      return res.status(404).json({ error: 'No matching application found for those credentials.' });
    }

    const app = JSON.parse(rows[0].error_message);
    if ((app.email || '').toLowerCase() !== email) {
      return res.status(404).json({ error: 'No matching application found for those credentials.' });
    }

    // Return ONLY permitted public fields (never expose privateNotes or resume)
    return res.status(200).json({
      referenceId: app.referenceId,
      position: app.position,
      status: app.status || 'Application Received',
      interviewAt: app.interviewAt || null,
      updatedAt: app.updatedAt || app.createdAt
    });
  } catch {
    return res.status(500).json({ error: 'Could not verify application status.' });
  }
}
