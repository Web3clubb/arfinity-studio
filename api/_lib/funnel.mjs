// Shared logic for the /brief funnel lead endpoint (api/funnel-lead.mjs).
// Files under api/_lib are not deployed as functions (leading underscore).
import { cleanLine, resendConfig, supabaseConfig } from '../../netlify/lib/leads.mjs';

export const LABELS = {
  business: { local: 'Local business', ecom: 'E-commerce / product brand', creator: 'Coach, creator or personal brand', b2b: 'Agency, SaaS or B2B', other: 'Something else' },
  needs: { short: 'Short-form videos', long: 'Long-form YouTube edits', ads: 'Meta Ads management', unsure: 'Not sure — guide me' },
  goal: { leads: 'More leads & enquiries', sales: 'More orders & sales', audience: 'A bigger audience', authority: 'Authority & trust' },
  volume: { starter: '4 – 8 pieces / month', steady: '12 – 20 pieces / month', scale: '30+ pieces / month', unsure: 'Not sure yet' },
  package: { ignite: 'Ignite', orbit: 'Orbit', infinity: 'Infinity' },
  lang: { en: '🇬🇧 English', tr: '🇹🇷 Turkish', fa: '🇮🇷 Persian' },
};
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VID_RE = /^[A-Za-z0-9-]{6,64}$/;

/** Instagram username from "@name", "name" or an instagram.com link; null when nothing usable. */
export function cleanHandle(value) {
  const h = String(value ?? '').trim()
    .replace(/^(https?:\/\/)?(www\.)?(instagram\.com|instagr\.am)\//i, '')
    .replace(/[/?#].*$/, '').replace(/^@+/, '')
    .replace(/[^A-Za-z0-9._]/g, '').toLowerCase().slice(0, 30);
  return h || null;
}

const pickId = (group, v) => (Object.prototype.hasOwnProperty.call(LABELS[group], v) ? v : null);

/** Cleans the browser payload. Unknown values become null; never throws. */
export function parseFunnelEvent(body) {
  if (!body || typeof body !== 'object') return null;
  const event = body.event === 'quiz_complete' || body.event === 'whatsapp_click' ? body.event : null;
  if (!event) return null;
  const a = body.answers && typeof body.answers === 'object' ? body.answers : {};
  const needs = Array.isArray(a.needs) ? [...new Set(a.needs.map((n) => pickId('needs', n)).filter(Boolean))].slice(0, 4) : [];
  const attr = body.attribution && typeof body.attribution === 'object' ? body.attribution : {};
  const utm = {};
  for (const k of UTM_KEYS) {
    const v = cleanLine(attr[k], k === 'fbclid' ? 300 : 150);
    utm[k] = v || null;
  }
  let page = null;
  try {
    const u = new URL(String(body.page || ''));
    if (u.protocol === 'https:' || u.protocol === 'http:') page = `${u.origin}${u.pathname}`.slice(0, 200);
  } catch { /* ignore */ }
  return {
    event,
    leadId: UUID_RE.test(String(body.lead_id || '')) ? String(body.lead_id) : null,
    visitorId: VID_RE.test(String(body.visitor_id || '')) ? String(body.visitor_id) : null,
    pkg: pickId('package', body.package),
    answers: {
      business: pickId('business', a.business),
      needs,
      goal: pickId('goal', a.goal),
      volume: pickId('volume', a.volume),
      name: cleanLine(a.name, 60) || null, // older cached pages still send a first name
      instagram: cleanHandle(a.instagram),
      brand: cleanLine(a.brand, 80) || null,
    },
    utm,
    page,
    lang: pickId('lang', body.lang),
  };
}

// ---- Supabase ---------------------------------------------------------------------------------
async function sb(config, path, { method = 'GET', body, prefer } = {}) {
  const headers = { apikey: config.key, Authorization: `Bearer ${config.key}`, 'Content-Type': 'application/json' };
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${config.url}/rest/v1/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    const err = new Error(`Supabase ${method} ${path.split('?')[0]} failed with ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export async function insertFunnelLead(config, ev) {
  const body = {
    visitor_id: ev.visitorId,
    name: ev.answers.name,
    brand: ev.answers.brand,
    business: ev.answers.business,
    needs: ev.answers.needs,
    goal: ev.answers.goal,
    volume: ev.answers.volume,
    recommended_package: ev.pkg,
    lang: ev.lang,
    ...ev.utm,
    page: ev.page,
  };
  const insert = (b) => sb(config, 'funnel_leads?select=id', { method: 'POST', prefer: 'return=representation', body: b });
  if (!ev.answers.instagram) return (await insert(body))?.[0]?.id || null;
  try {
    return (await insert({ ...body, instagram: ev.answers.instagram }))?.[0]?.id || null;
  } catch (err) {
    // the instagram column is not there yet: keep the lead, with the username in notes
    if (err?.status !== 400) throw err;
    return (await insert({ ...body, notes: `Instagram: @${ev.answers.instagram}` }))?.[0]?.id || null;
  }
}

export async function patchFunnelLead(config, id, fields) {
  await sb(config, `funnel_leads?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', prefer: 'return=minimal', body: fields });
}

export { supabaseConfig };

// ---- "How to answer" hints, so the WhatsApp reply can start informed ---------------------------
export function replyHints(ev) {
  const { business, needs, goal, volume } = ev.answers;
  const hints = [];
  const goalHint = {
    leads: 'Lead with booked calls / enquiries: show a before-after of a client whose inbox filled up.',
    sales: 'Talk revenue, not views: ask their AOV and current monthly sales, then frame the package as ROAS.',
    audience: 'Talk reach and consistency: posting rhythm, hooks, and how fast short-form compounds.',
    authority: 'Talk trust: long-form depth, testimonials and a consistent face-to-camera presence.',
  }[goal];
  if (goalHint) hints.push(goalHint);
  if (needs.includes('ads')) hints.push('Ask for their monthly ad budget and whether a Meta Pixel / ad account already exists.');
  if (needs.includes('long')) hints.push('Ask for their YouTube channel link and how often they record.');
  if (needs.includes('short') && !needs.includes('long')) hints.push(`Ask whether they film themselves or need footage sourced${ev.answers.instagram ? '' : '; ask for their IG/TikTok handle'}.`);
  if (needs.includes('unsure') || needs.length === 0) hints.push('They want guidance: ask 2 questions (who buys from you, where do they hang out) and recommend.');
  if (volume === 'unsure') hints.push('Volume undecided: anchor on the recommended package, offer one tier down as the safe start.');
  if (volume === 'scale') hints.push('High volume: offer a 3-month commitment for a better monthly rate.');
  if (business === 'local') hints.push('Local business: mention location targeting and a quick on-site shoot day.');
  if (business === 'ecom') hints.push('E-commerce: ask for 3 hero products and their best-selling price point.');
  if (ev.lang === 'fa') hints.unshift('They took the brief in Persian: reply in Persian (فارسی).');
  if (ev.lang === 'tr') hints.unshift('They took the brief in Turkish: reply in Turkish (Türkçe).');
  return hints.slice(0, 4);
}

// ---- Email (Resend) -----------------------------------------------------------------------------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function renderFunnelEmail(ev, { id } = {}) {
  const L = LABELS;
  const who = [ev.answers.instagram && `@${ev.answers.instagram}`, ev.answers.name, ev.answers.brand].filter(Boolean).join(' · ') || 'A visitor';
  const pkg = L.package[ev.pkg] || '—';
  const ad = [ev.utm.utm_campaign, ev.utm.utm_content].filter(Boolean).join(' / ');
  const source = [ev.utm.utm_source, ev.utm.utm_medium].filter(Boolean).join(' / ') || (ev.utm.fbclid ? 'facebook (fbclid)' : 'direct / organic');
  const rows = [
    ['Instagram', ev.answers.instagram ? `@${ev.answers.instagram} · https://www.instagram.com/${ev.answers.instagram}/` : '— (skipped)'],
    ...(ev.answers.name ? [['Name', ev.answers.name]] : []),
    ['Business name', ev.answers.brand || '—'],
    ['Package they chose', pkg],
    ['Language — reply in', L.lang[ev.lang] || '🇬🇧 English'],
    ['Business', L.business[ev.answers.business] || '—'],
    ['Needs', ev.answers.needs.map((n) => L.needs[n]).join(', ') || '—'],
    ['Main goal', L.goal[ev.answers.goal] || '—'],
    ['Monthly volume', L.volume[ev.answers.volume] || '—'],
    ['Came from', source],
    ['Campaign / ad', ad || '—'],
    ['Time', `${new Date().toISOString().replace('T', ' ').slice(0, 16)} UTC`],
  ];
  const hints = replyHints(ev);
  const subject = `🟢 ${who} is opening WhatsApp — ${pkg} brief`;
  const html = `<!doctype html><html><body style="margin:0;padding:16px;background:#0b0b10;font-family:Arial,Helvetica,sans-serif;color:#15151c">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:8px;padding:24px">
<p style="margin:0 0 4px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#6b4dff">New funnel brief · arfinity.studio/brief</p>
<h1 style="margin:0 0 6px;font-size:22px;line-height:1.25">${esc(who)} → ${esc(pkg)}</h1>
<p style="margin:0 0 18px;font-size:14px;color:#555">They just tapped “Order on WhatsApp”. Their message should arrive in your WhatsApp in a moment.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:15px">
${rows.map(([k, v]) => `<tr><td style="padding:9px 0;border-top:1px solid #eee;color:#666;width:38%;vertical-align:top">${esc(k)}</td><td style="padding:9px 0;border-top:1px solid #eee;vertical-align:top;word-break:break-word">${esc(v)}</td></tr>`).join('')}
</table>
${hints.length ? `<h2 style="margin:22px 0 8px;font-size:15px">How to answer</h2><ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.5">${hints.map((h) => `<li style="margin:0 0 6px">${esc(h)}</li>`).join('')}</ul>` : ''}
<p style="margin:22px 0 0;font-size:12px;color:#888">${id ? `Brief ID ${esc(id)} · Supabase → funnel_leads` : 'Not stored in Supabase (storage unavailable) — this email is the record.'}</p>
</div></body></html>`;
  const text = [
    `${who} → ${pkg} (tapped "Order on WhatsApp")`,
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(hints.length ? ['', 'How to answer:', ...hints.map((h) => `- ${h}`)] : []),
    '',
    id ? `Brief ID: ${id}` : 'Not stored in Supabase.',
  ].join('\n');
  return { subject, html, text };
}

/** Never throws. */
export async function sendFunnelEmail(ev, { id } = {}) {
  const config = resendConfig();
  if (!config) return { sent: false, error: 'resend_not_configured' };
  try {
    const { subject, html, text } = renderFunnelEmail(ev, { id });
    const key = `funnel-wa-${id || ev.visitorId || 'anon'}-${ev.pkg || 'none'}`.slice(0, 200);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify({ from: config.from, to: [config.to], subject, html, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { sent: false, error: `resend_http_${res.status}` };
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err?.name === 'TimeoutError' ? 'resend_timeout' : 'resend_network_error' };
  }
}
