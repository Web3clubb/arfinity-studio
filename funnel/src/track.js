// Meta Pixel (browser) + Conversions API (server, /api/capi) with shared event IDs,
// so Meta counts each event once and still sees the ones ad blockers or iOS hide.
// Also: UTM + fbclid capture, GTM dataLayer.
import { CONFIG } from './config.js';
import { LANG } from './i18n.js';
import { consent, onConsent } from './consent.js';

const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* private mode */ } return v; };
const rid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

// anonymous visitor id (hashed server-side as external_id → better matching across events)
const visitorId = store('arf_vid') || store('arf_vid', rid());

// first-touch attribution: which ad / campaign brought this visitor
const qs = new URLSearchParams(location.search);
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
let utm = {};
try { utm = JSON.parse(sessionStorage.getItem('arf_utm') || '{}'); } catch (e) { utm = {}; }
if (UTM_KEYS.some((k) => qs.get(k))) {
  utm = {};
  UTM_KEYS.forEach((k) => { if (qs.get(k)) utm[k] = qs.get(k).slice(0, 120); });
  try { sessionStorage.setItem('arf_utm', JSON.stringify(utm)); } catch (e) { /* noop */ }
}
const pixelConfigured = Boolean(CONFIG.metaPixelId);
let pixelOn = false; // true only after the visitor accepts cookies (see consent.js)
let capiOn = false;
let userName = '';
const pending = []; // Meta events from before the choice; sent on Accept, dropped on Decline

function enableMeta() {
  if (!pixelConfigured || pixelOn) return;
  // _fbc cookie from fbclid (the pixel also does this; we do it too so the server always has it)
  if (utm.fbclid && !/(^|; )_fbc=/.test(document.cookie)) {
    document.cookie = `_fbc=fb.1.${Date.now()}.${utm.fbclid}; path=/; max-age=7776000; SameSite=Lax`;
  }
  /* eslint-disable */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  window.fbq('init', CONFIG.metaPixelId, { external_id: visitorId });
  pixelOn = true;
  capiOn = Boolean(CONFIG.capiEndpoint) && location.protocol === 'https:';
  pending.splice(0).forEach((a) => send(...a));
}
if (consent() === 'granted') enableMeta();
onConsent((v) => { if (v === 'granted') enableMeta(); else pending.length = 0; });

function send(metaEvent, params, standard) {
  if (!pixelOn) { if (pixelConfigured && consent() === null) pending.push([metaEvent, params, standard]); return; }
  const eventID = rid();
  const custom = { ...params, lang: LANG, ...pick(utm, ['utm_source', 'utm_campaign', 'utm_content']) };
  try {
    if (pixelOn) window.fbq(standard ? 'track' : 'trackCustom', metaEvent, custom, { eventID });
  } catch (e) { /* noop */ }
  if (capiOn) {
    try {
      fetch(CONFIG.capiEndpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ event_name: metaEvent, event_id: eventID, url: location.href, vid: visitorId, fn: userName, fbclid: utm.fbclid || '', custom_data: custom }),
      }).catch(() => {});
    } catch (e) { /* never block the funnel */ }
  }
}
const pick = (o, keys) => keys.reduce((a, k) => (o[k] ? { ...a, [k]: o[k] } : a), {});

// funnel event → Meta event
//   standard events (usable as ad optimisation goals):
//     PageView · ViewContent = started the brief · Lead = finished the brief · Contact = tapped WhatsApp
//   custom events (for audiences + creative insight):
//     IntroWatched {percent} · IntroSkipped {second} · QuizStep {step, question}
const MAP = {
  page_view: ['PageView', true],
  quiz_start: ['ViewContent', true],
  quiz_complete: ['Lead', true],
  whatsapp_click: ['Contact', true],
  intro_progress: ['IntroWatched', false],
  intro_skip: ['IntroSkipped', false],
  quiz_step: ['QuizStep', false],
};

export function track(event, data = {}) {
  try { (window.dataLayer = window.dataLayer || []).push({ event: `arf_${event}`, ...data, ...utm }); } catch (e) { /* noop */ }
  const m = MAP[event];
  if (!m) return;
  const params = { ...data };
  if (event === 'quiz_complete' || event === 'whatsapp_click') {
    params.content_name = data.package;
    params.content_category = 'content-engine-package';
  }
  if (event === 'quiz_start') params.content_name = 'brief';
  send(m[0], params, m[1]);
}

export function setUserName(name) { userName = (name || '').trim().toLowerCase(); }
export const attribution = () => ({ ...utm });
