// Serverless Career & Internship Application Endpoint (Phase 07)
// Enforces server-side validation, spam protection, file type/size limits, duplicate check, and optional email confirmation.

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jgvgqgbhzadxvcolgvly.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';

const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function generateRefId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'EWK-CAR-';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

async function handleTrack(req, res) {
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

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (req.query?.action === 'track' || (req.url && req.url.includes('careers-track'))) {
    return handleTrack(req, res);
  }

  const b = req.body || {};
  if (b.website_hp && String(b.website_hp).trim() !== '') {
    return res.status(400).json({ error: 'Invalid submission.' });
  }

  const fullName = String(b.fullName || '').trim().slice(0, 120);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 160);
  const phone = String(b.phone || '').trim().slice(0, 40);
  const location = String(b.location || '').trim().slice(0, 120);
  const position = String(b.position || '').trim().slice(0, 160);
  const education = String(b.education || '').trim().slice(0, 200);
  const skills = String(b.skills || '').trim().slice(0, 500);
  const experience = String(b.experience || '').trim().slice(0, 200);
  const linkedin = String(b.linkedin || '').trim().slice(0, 260);
  const portfolio = String(b.portfolio || '').trim().slice(0, 260);
  const coverLetter = String(b.coverLetter || '').trim().slice(0, 2500);
  const consent = b.consent === true;

  if (fullName.length < 2) return res.status(400).json({ error: 'Full name is required.' });
  if (!isValidEmail(email)) return res.status(400).json({ error: 'Valid email is required.' });
  if (phone.length < 7) return res.status(400).json({ error: 'Valid phone number is required.' });
  if (!location || !position || !education || !skills || !experience) {
    return res.status(400).json({ error: 'All required profile fields must be completed.' });
  }
  if (coverLetter.length < 20) {
    return res.status(400).json({ error: 'Please write a brief cover letter (at least 20 characters).' });
  }
  if (!consent) {
    return res.status(400).json({ error: 'Consent to data processing is required.' });
  }

  // Validate resume upload if provided (max 2MB raw -> ~2.7MB base64)
  let resume = null;
  if (b.resume && typeof b.resume === 'object') {
    const mime = String(b.resume.mime || '');
    const name = String(b.resume.name || '').slice(0, 140);
    const dataUrl = String(b.resume.dataUrl || '');
    if (!ALLOWED_MIME.has(mime) && !/\.(pdf|doc|docx)$/i.test(name)) {
      return res.status(400).json({ error: 'Only PDF, DOC, or DOCX resume files are allowed.' });
    }
    if (dataUrl.length > 2900000) {
      return res.status(400).json({ error: 'Resume file exceeds 2 MB limit.' });
    }
    resume = { name, mime, dataUrl };
  }

  // Duplicate submission protection (same email + position)
  try {
    const dupRes = await fetch(
      `${SUPABASE_URL}/rest/v1/compiler_telemetry?select=session_id,error_message&session_id=like.ELITE_CAREER_APP_*&order=id.desc&limit=50`,
      {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
      }
    );
    if (dupRes.ok) {
      const rows = await dupRes.json();
      const duplicate = rows.some((r) => {
        try {
          const parsed = JSON.parse(r.error_message || '{}');
          return parsed.email === email && parsed.position === position;
        } catch { return false; }
      });
      if (duplicate) {
        return res.status(409).json({ error: 'An application with this email for the same position already exists.' });
      }
    }
  } catch {}

  const referenceId = generateRefId();
  const appRecord = {
    referenceId,
    fullName,
    email,
    phone,
    location,
    position,
    education,
    skills,
    experience,
    linkedin,
    portfolio,
    resume,
    coverLetter,
    consent: true,
    status: 'Application Received',
    privateNotes: '',
    interviewAt: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  try {
    const [telRes, leadRes] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/compiler_telemetry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({
          session_id: `ELITE_CAREER_APP_${referenceId}`,
          user_id: referenceId,
          user_name: fullName,
          language: 'json',
          status: 'Application Received',
          line_count: 1,
          error_message: JSON.stringify(appRecord)
        })
      }),
      fetch(`${SUPABASE_URL}/rest/v1/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({
          name: fullName,
          email,
          phone,
          category: 'Career Application',
          message: `Ref: ${referenceId} | Position: ${position} | Location: ${location} | Skills: ${skills}`,
          status: 'New'
        })
      })
    ]);

    if (!telRes.ok) {
      return res.status(502).json({ error: 'Could not persist application record. Please try again.' });
    }

    // Optional confirmation email only if RESEND_API_KEY is configured and confirmed 2xx
    let emailSent = false;
    if (process.env.RESEND_API_KEY) {
      try {
        const mailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`
          },
          body: JSON.stringify({
            from: process.env.CAREERS_FROM_EMAIL || 'Elite Web Kingdom <noreply@elitewebkingdom.in>',
            to: [email],
            subject: `Application Received (${referenceId}) — Elite Web Kingdom`,
            text: `Hello ${fullName},\n\nWe received your application for "${position}".\nReference ID: ${referenceId}\n\nYou can track your status at https://www.elitewebkingdom.in/careers#tracker using your Reference ID and Email.`
          })
        });
        emailSent = mailRes.ok;
      } catch { emailSent = false; }
    }

    return res.status(200).json({
      ok: true,
      referenceId,
      emailSent,
      status: 'Application Received'
    });
  } catch {
    return res.status(500).json({ error: 'Server error while submitting application.' });
  }
}
