// Meta Conversions API relay (Vercel serverless function).
// The browser sends each funnel event here with the same event_id the Pixel used,
// so Meta de-duplicates them and still counts events that ad blockers / iOS block.
//
// Vercel → Project → Settings → Environment Variables:
//   META_PIXEL_ID        your Pixel / dataset ID
//   META_CAPI_TOKEN      Events Manager → your dataset → Settings → Conversions API → Generate access token
//   META_TEST_EVENT_CODE (optional) from Events Manager → Test events, while testing. Remove after.
import crypto from 'node:crypto';

const API_VERSION = process.env.META_API_VERSION || 'v26.0';
const ALLOWED = new Set(['PageView', 'ViewContent', 'Lead', 'Contact', 'IntroWatched', 'IntroSkipped', 'QuizStep']);
const sha = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const cookies = (h = '') => Object.fromEntries(h.split(';').map((c) => c.trim().split('=')).filter((p) => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  const PIXEL = process.env.META_PIXEL_ID;
  const TOKEN = process.env.META_CAPI_TOKEN;
  if (!PIXEL || !TOKEN) return res.status(204).end();

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b || '{}'); } catch (e) { b = {}; } }
  b = b || {};
  if (!ALLOWED.has(b.event_name) || typeof b.event_id !== 'string') return res.status(400).json({ ok: false });

  const ck = cookies(req.headers.cookie);
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress;
  const user_data = {
    client_ip_address: ip,
    client_user_agent: req.headers['user-agent'] || '',
  };
  if (ck._fbp) user_data.fbp = ck._fbp;
  if (ck._fbc) user_data.fbc = ck._fbc;
  else if (b.fbclid) user_data.fbc = `fb.1.${Date.now()}.${String(b.fbclid).slice(0, 200)}`;
  if (b.vid) user_data.external_id = [sha(String(b.vid).slice(0, 80))];
  const fn = String(b.fn || '').toLowerCase().replace(/[^\p{L}]/gu, '');
  if (fn) user_data.fn = [sha(fn)];

  const custom = {};
  for (const [k, v] of Object.entries(b.custom_data || {}).slice(0, 15)) {
    if (['string', 'number', 'boolean'].includes(typeof v)) custom[k] = typeof v === 'string' ? v.slice(0, 120) : v;
  }

  const payload = {
    data: [{
      event_name: b.event_name,
      event_time: Math.floor(Date.now() / 1000),
      event_id: b.event_id.slice(0, 64),
      event_source_url: String(b.url || '').slice(0, 500),
      action_source: 'website',
      user_data,
      custom_data: custom,
    }],
  };
  if (process.env.META_TEST_EVENT_CODE) payload.test_event_code = process.env.META_TEST_EVENT_CODE;

  try {
    const r = await fetch(`https://graph.facebook.com/${API_VERSION}/${PIXEL}/events?access_token=${encodeURIComponent(TOKEN)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const out = await r.json().catch(() => ({}));
    return res.status(r.ok ? 200 : 502).json({ ok: r.ok, received: out.events_received, error: out.error?.message });
  } catch (e) {
    return res.status(502).json({ ok: false });
  }
}
