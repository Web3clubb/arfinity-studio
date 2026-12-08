// ─────────────────────────────────────────────────────────────────────────────
//  ARFINITY STUDIO — FUNNEL CONFIG
//  Everything you will ever want to edit lives in this one file.
// ─────────────────────────────────────────────────────────────────────────────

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

  // ── The quiz ───────────────────────────────────────────────────────────────
  quiz: [
    {
      id: 'business',
      type: 'single',
      kicker: 'Your business',
      title: 'What are you building?',
      hint: 'Pick the closest match.',
      options: [
        { id: 'local', label: 'Local business', desc: 'Clinic, salon, restaurant, gym, real estate…', icon: 'pin' },
        { id: 'ecom', label: 'E-commerce / product brand', desc: 'You sell products online', icon: 'bag' },
        { id: 'creator', label: 'Coach, creator or personal brand', desc: 'You are the face of the business', icon: 'user' },
        { id: 'b2b', label: 'Agency, SaaS or B2B', desc: 'Trust and authority close the deal', icon: 'brief' },
        { id: 'other', label: 'Something else', desc: 'We work across industries', icon: 'spark' },
      ],
    },
    {
      id: 'needs',
      type: 'multi',
      kicker: 'Your engine',
      title: 'What should we run for you?',
      hint: 'Choose everything that applies.',
      options: [
        { id: 'short', label: 'Short-form videos', desc: 'Reels · TikTok · YouTube Shorts · Facebook · LinkedIn', icon: 'short' },
        { id: 'long', label: 'Long-form YouTube edits', desc: 'Retention-first edits, thumbnails & titles', icon: 'long' },
        { id: 'ads', label: 'Meta Ads management', desc: 'Facebook + Instagram ads, from creative to scale', icon: 'ads' },
        { id: 'unsure', label: 'Not sure — guide me', desc: 'We will recommend the right mix', icon: 'spark', exclusive: true },
      ],
    },
    {
      id: 'goal',
      type: 'single',
      kicker: 'Your goal',
      title: 'What is the #1 result you want?',
      hint: 'One answer — we will build around it.',
      options: [
        { id: 'leads', label: 'More leads & enquiries', desc: 'Fill the inbox and the calendar', icon: 'mail' },
        { id: 'sales', label: 'More orders & sales', desc: 'Turn attention into revenue', icon: 'bag' },
        { id: 'audience', label: 'A bigger audience', desc: 'Followers, views, reach', icon: 'users' },
        { id: 'authority', label: 'Authority & trust', desc: 'Become the obvious choice in your market', icon: 'star' },
      ],
    },
    {
      id: 'volume',
      type: 'single',
      kicker: 'Your pace',
      title: 'How much content, every month?',
      hint: 'Rough is fine — we can adjust on WhatsApp.',
      options: [
        { id: 'starter', label: '4 – 8 pieces', desc: 'Getting started', icon: 'one' },
        { id: 'steady', label: '12 – 20 pieces', desc: 'Posting consistently', icon: 'two' },
        { id: 'scale', label: '30+ pieces', desc: 'Dominating the feed', icon: 'three' },
        { id: 'unsure', label: 'Not sure yet', desc: 'Advise me', icon: 'spark' },
      ],
    },
    {
      id: 'name',
      type: 'text',
      kicker: 'Last step',
      title: 'Who are we talking to?',
      hint: 'Both optional — they go in your WhatsApp message so we can look you up and reply with real ideas.',
      placeholder: 'Your first name',
      placeholder2: 'Business name or @instagram',
    },
  ],

  // ── The packages (placeholders — edit names, counts and bullets freely) ──────
  packages: [
    {
      id: 'ignite',
      name: 'Ignite',
      tagline: 'Show up everywhere, every single week.',
      items: [
        '12 short-form edits / month — Reels, TikTok, Shorts',
        'Scroll-stopping hooks, captions & cover frames',
        'Platform-ready exports for every channel',
        'Monthly content calendar',
      ],
    },
    {
      id: 'orbit',
      name: 'Orbit',
      tagline: 'Short-form reach plus long-form depth.',
      items: [
        '16 short-form edits / month',
        '2 long-form YouTube edits / month',
        'Thumbnail & title direction',
        'Long-form chopped into extra shorts',
        'Monthly content calendar',
      ],
    },
    {
      id: 'infinity',
      name: 'Infinity',
      tagline: 'The full content engine — organic and paid.',
      items: [
        '24 short-form edits / month',
        '4 long-form YouTube edits / month',
        'Meta Ads management — setup, creative testing, weekly optimisation',
        'Ad creatives built from your best content',
        'Monthly performance report',
      ],
    },
  ],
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
