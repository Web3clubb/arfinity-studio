// ─────────────────────────────────────────────────────────────────────────────
//  ARFINITY STUDIO — FUNNEL CONFIG
//  Settings live here; every visible word lives in src/locales/<en|tr|fa>.js.
// ─────────────────────────────────────────────────────────────────────────────

import { L } from './i18n.js';

const qs = new URLSearchParams(location.search);

export const CONFIG = {
  brand: 'Arfinity Studio',

  // ▶ YOUR WHATSAPP NUMBER — country code + number, digits only.
  //   e.g. Pakistan 923001234567 · UAE 971501234567 · UK 447700900123 · US 15551234567
  //   While this is empty the button still works: WhatsApp opens with the brief
  //   pre-filled and lets the visitor pick a contact (fine for previews).
  whatsappNumber: (qs.get('wa') || '905468779978').replace(/\D/g, ''),

  // ▶ OPTIONAL — use a real MP4 as the intro instead of the built-in 3D film.
  //   Put the file next to index.html (e.g. './intro.mp4') or use a full URL.
  //   It autoplays muted, then the quiz starts when it ends.
  introVideo: '',

  // ▶ OPTIONAL — every finished quiz + every WhatsApp click is POSTed here as
  //   form fields (works with Make / Zapier / n8n / Google Apps Script webhooks).
  leadWebhook: '',

  // ▶ Your own site's lead endpoint (Vercel function). Saves every finished
  //   brief to Supabase and emails you a summary when someone taps WhatsApp.
  leadEndpoint: '/api/funnel-lead',

  // ▶ OPTIONAL — Meta Pixel. Fires ViewContent (quiz start), Lead (quiz done),
  //   Contact (WhatsApp click) so your own Meta ads can optimise on real leads.
  metaPixelId: '1802309854201505',

  // ▶ Conversions API endpoint (server-side copy of every Pixel event).
  //   Works automatically once the site runs on Vercel with the env vars
  //   META_PIXEL_ID + META_CAPI_TOKEN set (see README). Leave as is.
  capiEndpoint: '/api/capi',

  // ── The quiz: structure lives here, the words live in src/locales/<lang>.js ──
  quiz: [
    { id: 'business', type: 'single', options: [['local', 'pin'], ['ecom', 'bag'], ['creator', 'user'], ['b2b', 'brief'], ['other', 'spark']] },
    { id: 'needs', type: 'multi', options: [['short', 'short'], ['long', 'long'], ['ads', 'ads'], ['unsure', 'spark', true]] },
    { id: 'goal', type: 'single', options: [['leads', 'mail'], ['sales', 'bag'], ['audience', 'users'], ['authority', 'star']] },
    { id: 'volume', type: 'single', options: [['starter', 'one'], ['steady', 'two'], ['scale', 'three'], ['unsure', 'spark']] },
    { id: 'name', type: 'text' },
  ].map((s) => {
    const t = L.quiz[s.id];
    return {
      ...t,
      id: s.id,
      type: s.type,
      options: s.options && s.options.map(([id, icon, exclusive]) => ({ id, icon, exclusive: !!exclusive, label: t.options[id][0], desc: t.options[id][1] })),
    };
  }),

  // ── The packages (names stay the same in every language) ──
  packages: [
    { id: 'ignite', name: 'Ignite' },
    { id: 'orbit', name: 'Orbit' },
    { id: 'infinity', name: 'Infinity' },
  ].map((p) => ({ ...p, ...L.packages[p.id] })),
};

// ── Recommendation logic ─────────────────────────────────────────────────────
// Returns the id of the package that best matches the answers.
export function recommend(a) {
  const needs = new Set(a.needs || []);
  const has = (k) => needs.has(k);
  let tier;

  if (has('ads')) tier = 2;
  else if (has('long')) tier = 1;
  else if (has('short')) tier = 0;
  else {
    // "Not sure" → decide from the goal
    tier = { sales: 2, leads: 2, authority: 1, audience: 0 }[a.goal] ?? 1;
  }
  if (a.volume === 'scale' && tier < 1) tier = 1;
  if (a.volume === 'scale' && has('short') && has('long')) tier = Math.max(tier, 2);
  return ['ignite', 'orbit', 'infinity'][tier];
}
