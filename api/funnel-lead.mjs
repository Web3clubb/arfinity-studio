// Vercel Serverless Function: POST /api/funnel-lead
// Called by the /brief funnel:
//   quiz_complete  → stores the brief in Supabase funnel_leads, returns { ok, id }
//   whatsapp_click → marks the brief as "opened WhatsApp" and sends you the summary
//                    with reply hints on Telegram (see api/_lib/telegram.mjs) and by email
//                    (RESEND_API_KEY + ADMIN_NOTIFICATION_EMAIL).
// Storage or email being down never breaks the funnel: it always answers 200 for valid events.
import { clientKey, rateLimited } from '../netlify/lib/leads.mjs';
import { insertFunnelLead, parseFunnelEvent, patchFunnelLead, sendFunnelEmail, supabaseConfig } from './_lib/funnel.mjs';
import { sendTelegramLead } from './_lib/telegram.mjs';

const MAX_BODY_BYTES = 8_000;

function send(res, status, payload) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).send(JSON.stringify(payload));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { ok: false });
  }
  let body = req.body;
  if (typeof body === 'string') {
    if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) return send(res, 413, { ok: false });
    try { body = JSON.parse(body || '{}'); } catch { return send(res, 400, { ok: false }); }
  }
  if (Buffer.byteLength(JSON.stringify(body || {}), 'utf8') > MAX_BODY_BYTES) return send(res, 413, { ok: false });

  if (rateLimited(`funnel:${clientKey(req.headers)}`, { limit: 20, windowMs: 10 * 60 * 1000 })) {
    return send(res, 429, { ok: false });
  }

  const ev = parseFunnelEvent(body);
  if (!ev) return send(res, 400, { ok: false });

  const db = supabaseConfig();

  if (ev.event === 'quiz_complete') {
    let id = null;
    if (db) {
      try { id = await insertFunnelLead(db, ev); } catch (err) { console.error('[funnel-lead] insert failed', { status: err?.status }); }
    }
    return send(res, 200, { ok: true, id });
  }

  // whatsapp_click
  let id = ev.leadId;
  if (db && !id) {
    // storage missed the quiz_complete (or it raced): store the brief now
    try { id = await insertFunnelLead(db, ev); } catch (err) { console.error('[funnel-lead] late insert failed', { status: err?.status }); }
  }
  if (db && id) {
    try { await patchFunnelLead(db, id, { chosen_package: ev.pkg, whatsapp_clicked_at: new Date().toISOString() }); } catch (err) {
      console.error('[funnel-lead] click update failed', { status: err?.status });
    }
  }
  const [tgNote, mailNote] = await Promise.all([sendTelegramLead(db, ev, { id }), sendFunnelEmail(ev, { id })]);
  const sent = tgNote.sent || mailNote.sent;
  const errors = [tgNote, mailNote].filter((n) => !n.sent).map((n) => n.error).join(', ');
  if (errors) console.warn('[funnel-lead] notification issues', { errors });
  if (db && id) {
    try {
      await patchFunnelLead(db, id, sent ? { notified_at: new Date().toISOString(), notification_error: errors || null } : { notification_error: errors });
    } catch { /* bookkeeping only */ }
  }
  return send(res, 200, { ok: true, id });
}
