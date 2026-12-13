// Serverless WhatsApp Certificate Delivery Endpoint (Phase: Enterprise Certificates)
// Uses official WhatsApp Cloud API when WHATSAPP_CLOUD_API_TOKEN & WHATSAPP_PHONE_NUMBER_ID are set.
// Falls back honestly to an encoded wa.me click-to-chat URL for manual admin review when not configured.

import { verifyAdminSession, hasAdminPermission } from './admin-gateway.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jgvgqgbhzadxvcolgvly.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_5ToLoZzsP_B3FQoYBzTnEA_re1QwPPv';

const sentIdempotencyCache = new Map();

export function buildWhatsAppMessage({ recipientName, certificateType, programName, certificateId, verificationUrl }) {
  return [
    `Hello ${recipientName}! 🎉`,
    '',
    'Congratulations!',
    '',
    `Elite Web Kingdom is pleased to inform you that your ${certificateType} for ${programName} has been officially issued.`,
    '',
    `Your Certificate ID: ${certificateId}`,
    '',
    'You can access and verify your certificate using the link below:',
    '',
    verificationUrl,
    '',
    'Your certificate is also available as a PDF.',
    '',
    'Thank you for being a part of Elite Web Kingdom.',
    '',
    'Building Digital Empires.',
    'Team Elite Web Kingdom',
    'https://www.elitewebkingdom.in/'
  ].join('\n');
}

function normalizePhone(raw) {
  return String(raw || '').replace(/[^\d]/g, '');
}

async function logDelivery(certId, recipient, status, providerId, errorMsg) {
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/compiler_telemetry`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({
        session_id: 'ELITE_CERT_DELIVERY_LOGS',
        user_id: 'ADMIN',
        user_name: certId,
        language: 'json',
        status,
        line_count: 1,
        error_message: JSON.stringify({
          certificateId: certId,
          channel: 'whatsapp',
          recipient,
          messageStatus: status,
          providerMessageId: providerId || null,
          errorMessage: errorMsg || null,
          sentAt: new Date().toISOString()
        })
      })
    });
  } catch {}
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const actor = await verifyAdminSession(req);
  if (!actor || !hasAdminPermission(actor.role, 'certificates', 'create')) {
    return res.status(401).json({ error: 'Unauthorized: valid authenticated administrator session required.' });
  }

  const body = req.body || {};
  const certificateId = String(body.certificateId || '').trim();
  const recipientName = String(body.recipientName || '').trim();
  const recipientWhatsapp = normalizePhone(body.recipientWhatsapp);
  const certificateType = String(body.certificateType || 'Certificate').trim();
  const programName = String(body.programName || 'Elite Web Kingdom Program').trim();
  const verificationUrl = String(body.verificationUrl || `https://www.elitewebkingdom.in/verify/${encodeURIComponent(certificateId)}`).trim();
  const forceResend = body.forceResend === true;

  if (!certificateId || !recipientName || recipientWhatsapp.length < 10) {
    return res.status(400).json({ error: 'Valid certificateId, recipientName, and WhatsApp number with country code are required.' });
  }

  const idempotencyKey = `${certificateId}:${recipientWhatsapp}`;
  if (!forceResend && Date.now() - (sentIdempotencyCache.get(idempotencyKey) || 0) < 120000) {
    return res.status(200).json({
      ok: true,
      mode: 'idempotent_skip',
      whatsappStatus: 'Delivered',
      message: 'WhatsApp delivery already triggered recently for this certificate.'
    });
  }

  const messageText = buildWhatsAppMessage({
    recipientName,
    certificateType,
    programName,
    certificateId,
    verificationUrl
  });
  const waMeUrl = `https://wa.me/${recipientWhatsapp}?text=${encodeURIComponent(messageText)}`;

  const token = process.env.WHATSAPP_CLOUD_API_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME;

  if (!token || !phoneNumberId) {
    await logDelivery(certificateId, recipientWhatsapp, 'Manual Review Required', null, 'WhatsApp Cloud API credentials not configured');
    return res.status(200).json({
      ok: true,
      mode: 'wa_me_fallback',
      whatsappStatus: 'Manual Review Required',
      waMeUrl,
      messageText
    });
  }

  try {
    const payload = templateName
      ? {
          messaging_product: 'whatsapp',
          to: recipientWhatsapp,
          type: 'template',
          template: {
            name: templateName,
            language: { code: 'en' },
            components: [
              {
                type: 'body',
                parameters: [
                  { type: 'text', text: recipientName },
                  { type: 'text', text: certificateType },
                  { type: 'text', text: programName },
                  { type: 'text', text: certificateId },
                  { type: 'text', text: verificationUrl }
                ]
              }
            ]
          }
        }
      : {
          messaging_product: 'whatsapp',
          to: recipientWhatsapp,
          type: 'text',
          text: { preview_url: true, body: messageText }
        };

    const apiRes = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(phoneNumberId)}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000)
    });

    const data = await apiRes.json();
    if (!apiRes.ok) {
      const errMsg = data?.error?.message || `WhatsApp API status ${apiRes.status}`;
      await logDelivery(certificateId, recipientWhatsapp, 'Failed', null, errMsg);
      return res.status(502).json({
        ok: false,
        mode: 'cloud_api_error',
        whatsappStatus: 'Failed',
        error: errMsg,
        waMeUrl
      });
    }

    const msgId = data?.messages?.[0]?.id || 'sent';
    sentIdempotencyCache.set(idempotencyKey, Date.now());
    await logDelivery(certificateId, recipientWhatsapp, 'Delivered', msgId, null);

    return res.status(200).json({
      ok: true,
      mode: 'cloud_api',
      whatsappStatus: 'Delivered',
      providerMessageId: msgId,
      waMeUrl
    });
  } catch (err) {
    await logDelivery(certificateId, recipientWhatsapp, 'Failed', null, err.message);
    return res.status(500).json({
      ok: false,
      mode: 'cloud_api_error',
      whatsappStatus: 'Failed',
      error: 'WhatsApp API request failed.',
      waMeUrl
    });
  }
}
