// Serverless Service Enquiry Endpoint with Server-Side Validation & Spam Protection
// Persists validated enquiries into Supabase `leads` table without exposing private keys.

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jgvgqgbhzadxvcolgvly.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body || {};

  // Honeypot spam check
  if (body.website_hp && String(body.website_hp).trim() !== '') {
    return res.status(400).json({ error: 'Invalid submission.' });
  }

  const fullName = String(body.fullName || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().slice(0, 160);
  const phone = String(body.phone || '').trim().slice(0, 40);
  const company = String(body.company || '').trim().slice(0, 120);
  const service = String(body.service || '').trim().slice(0, 120);
  const description = String(body.description || '').trim().slice(0, 2000);
  const budget = String(body.budget || '').trim().slice(0, 80);
  const timeline = String(body.timeline || '').trim().slice(0, 80);
  const requirements = typeof body.requirements === 'object' && body.requirements !== null ? body.requirements : {};

  if (fullName.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid business email address.' });
  }
  if (phone.length < 7) {
    return res.status(400).json({ error: 'Please enter a valid phone number.' });
  }
  if (!service) {
    return res.status(400).json({ error: 'Please select a required service.' });
  }
  if (description.length < 15) {
    return res.status(400).json({ error: 'Please describe your project requirements (at least 15 characters).' });
  }

  const reqLines = Object.entries(requirements)
    .filter(([, v]) => String(v || '').trim() !== '')
    .map(([k, v]) => `- ${k}: ${String(v).trim().slice(0, 200)}`);

  const formattedMessage = [
    `Company: ${company || 'N/A'}`,
    `Budget: ${budget || 'Not specified'} | Timeline: ${timeline || 'Not specified'}`,
    reqLines.length ? `Dynamic Requirements:\n${reqLines.join('\n')}` : '',
    `Project Description:\n${description}`
  ].filter(Boolean).join('\n\n');

  try {
    const dbRes = await fetch(`${SUPABASE_URL}/rest/v1/leads`, {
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
        category: `Service Enquiry: ${service}`,
        message: formattedMessage,
        status: 'New'
      })
    });

    if (!dbRes.ok) {
      const errText = await dbRes.text();
      return res.status(502).json({ error: `Could not store enquiry (${dbRes.status}). ${errText.slice(0, 120)}` });
    }

    return res.status(200).json({
      ok: true,
      message: 'Your service enquiry has been received by the Elite Web Kingdom engineering team.'
    });
  } catch (err) {
    return res.status(500).json({ error: 'Server error while submitting enquiry. Please retry or contact us via WhatsApp.' });
  }
}
