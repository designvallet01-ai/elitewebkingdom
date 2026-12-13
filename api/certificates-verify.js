// Public Certificate Verification API (Rate-limited, strips private PII)
// Supports GET /api/certificates-verify?id=ELITE-...

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jgvgqgbhzadxvcolgvly.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX = 60;
const verifyBuckets = new Map();

function checkVerifyRateLimit(ip) {
  const now = Date.now();
  const entry = verifyBuckets.get(ip) || { count: 0, resetAt: now + RATE_WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + RATE_WINDOW_MS;
  }
  entry.count += 1;
  verifyBuckets.set(ip, entry);
  return entry.count <= RATE_MAX;
}

export function computeVerificationStatus(cert) {
  if (!cert) return 'INVALID';
  const st = String(cert.status || '').toLowerCase();
  if (st === 'revoked') return 'REVOKED';
  if (cert.expiry_date) {
    const exp = new Date(cert.expiry_date);
    if (!Number.isNaN(exp.getTime()) && exp.getTime() < Date.now()) {
      return 'EXPIRED';
    }
  }
  if (st === 'verified' || st === 'valid' || st === 'active') return 'VALID';
  return 'INVALID';
}

export function sanitizePublicCertificate(cert) {
  if (!cert) return null;
  const computedStatus = computeVerificationStatus(cert);
  // Strictly omit recipient_email, recipient_whatsapp, issued_by from public response
  return {
    certificate_id: cert.certificate_id,
    main_heading: cert.main_heading,
    recipient_name: cert.recipient_name,
    award_category: cert.award_category,
    program_name: cert.program_name || cert.award_category,
    achievement_description: cert.achievement_description,
    performance_month: cert.performance_month,
    issue_date: cert.issue_date,
    expiry_date: cert.expiry_date || null,
    grade_or_marks: cert.grade_or_marks || null,
    issuer_name: cert.issuer_name || 'Elite Web Kingdom',
    signatory_name: cert.signatory_name || 'Bathala Harika',
    signatory_role: cert.signatory_role || 'Executive Director',
    signature_image: cert.signature_image || null,
    template_id: cert.template_id || 'achievement',
    verification_url: cert.verification_url || `https://www.elitewebkingdom.in/verify/${encodeURIComponent(cert.certificate_id)}`,
    verification_status: computedStatus,
    verified_at: new Date().toISOString()
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const clientIp = req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'anon';
  if (!checkVerifyRateLimit(String(clientIp))) {
    return res.status(429).json({ error: 'Too many verification requests. Please wait a moment.' });
  }

  const rawId = String(req.query?.id || '').trim().slice(0, 80);
  if (!rawId || !/^[a-zA-Z0-9_-]{4,80}$/.test(rawId)) {
    return res.status(400).json({ status: 'INVALID', error: 'Please provide a valid Certificate ID.' });
  }

  try {
    const queryUrl = `${SUPABASE_URL}/rest/v1/certificates?certificate_id=eq.${encodeURIComponent(rawId.toUpperCase())}&select=certificate_id,main_heading,recipient_name,award_category,program_name,achievement_description,performance_month,issue_date,expiry_date,grade_or_marks,issuer_name,signatory_name,signatory_role,signature_image,template_id,verification_url,status&limit=1`;
    const dbRes = await fetch(queryUrl, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
    });

    if (!dbRes.ok) {
      return res.status(502).json({ status: 'ERROR', error: 'Verification service temporarily unavailable.' });
    }

    const rows = await dbRes.json();
    if (!rows || !rows.length) {
      return res.status(404).json({ status: 'INVALID', error: 'Certificate ID not found.' });
    }

    const publicCert = sanitizePublicCertificate(rows[0]);

    // Log verification visit without exposing visitor PII
    fetch(`${SUPABASE_URL}/rest/v1/compiler_telemetry`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({
        session_id: 'ELITE_CERT_VERIFY_VISITS',
        user_id: 'PUBLIC_VERIFY',
        user_name: publicCert.certificate_id,
        language: 'json',
        status: publicCert.verification_status,
        line_count: 1,
        error_message: JSON.stringify({ certificateId: publicCert.certificate_id, status: publicCert.verification_status, verifiedAt: publicCert.verified_at })
      })
    }).catch(() => {});

    return res.status(200).json({ ok: true, status: publicCert.verification_status, certificate: publicCert });
  } catch {
    return res.status(500).json({ status: 'ERROR', error: 'Unable to verify certificate right now.' });
  }
}
