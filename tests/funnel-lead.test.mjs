import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/funnel-lead.mjs';
import capi from '../api/capi.js';
import { parseFunnelEvent, renderFunnelEmail } from '../api/_lib/funnel.mjs';

const OLD_ENV = { ...process.env };
const OLD_FETCH = globalThis.fetch;
let ipSeq = 0;
beforeEach(() => {
  process.env.SUPABASE_URL = 'https://example-project.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';
  process.env.RESEND_API_KEY = 're_test';
  process.env.ADMIN_NOTIFICATION_EMAIL = 'team@example.com';
});
afterEach(() => { process.env = { ...OLD_ENV }; globalThis.fetch = OLD_FETCH; });

function fakeRes() {
  const r = { statusCode: 200, headers: {}, body: '' };
  r.setHeader = (k, v) => { r.headers[k] = v; };
  r.status = (c) => { r.statusCode = c; return r; };
  r.send = (b) => { r.body = b; return r; };
  r.json = (b) => { r.body = JSON.stringify(b); return r; };
  r.end = () => r;
  return r;
}
const req = (body) => ({ method: 'POST', headers: { 'x-forwarded-for': `10.0.0.${++ipSeq}` }, body });
const LEAD = '3f2b8c1e-1d2a-4c3b-9a8f-0123456789ab';
const payload = (event, extra = {}) => ({
  event, package: 'infinity', visitor_id: 'abc-123-def',
  answers: { business: 'ecom', needs: ['short', 'ads', 'evil'], goal: 'sales', volume: 'steady', name: 'Asli <b>' },
  attribution: { utm_source: 'facebook', utm_campaign: 'brief_tr', utm_content: 'reel_3', bogus: 'x' },
  page: 'https://arfinity.studio/brief?utm_source=facebook', ...extra,
});

test('parse: whitelists answers and attribution', () => {
  const ev = parseFunnelEvent(payload('quiz_complete'));
  assert.deepEqual(ev.answers.needs, ['short', 'ads']);
  assert.equal(ev.page, 'https://arfinity.studio/brief');
  assert.equal(ev.utm.bogus, undefined);
  assert.equal(parseFunnelEvent({ event: 'drop_table' }), null);
});

test('quiz_complete stores the brief and returns its id', async () => {
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    calls.push([String(url), opts]);
    return new Response(JSON.stringify([{ id: LEAD }]), { status: 201 });
  };
  const res = fakeRes();
  await handler(req(payload('quiz_complete')), res);
  assert.equal(res.statusCode, 200);
  assert.equal(JSON.parse(res.body).id, LEAD);
  assert.equal(calls.length, 1);
  assert.ok(calls[0][0].includes('/rest/v1/funnel_leads'));
  const row = JSON.parse(calls[0][1].body);
  assert.equal(row.recommended_package, 'infinity');
  assert.equal(row.utm_campaign, 'brief_tr');
});

test('quiz_complete still answers 200 when Supabase is down', async () => {
  globalThis.fetch = async () => new Response('down', { status: 503 });
  const res = fakeRes();
  await handler(req(payload('quiz_complete')), res);
  assert.equal(res.statusCode, 200);
  assert.equal(JSON.parse(res.body).id, null);
});

test('whatsapp_click marks the lead and emails a summary with reply hints', async () => {
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    calls.push([String(url), opts]);
    if (String(url).includes('resend')) return new Response('{"id":"e"}', { status: 200 });
    return new Response('', { status: 204 });
  };
  const res = fakeRes();
  await handler(req(payload('whatsapp_click', { lead_id: LEAD })), res);
  assert.equal(res.statusCode, 200);
  const email = calls.find(([u]) => u.includes('resend'));
  assert.ok(email);
  const mail = JSON.parse(email[1].body);
  assert.match(mail.subject, /Infinity/);
  assert.match(mail.html, /How to answer/);
  assert.ok(!mail.html.includes('<b>'), 'name is escaped');
  assert.equal(email[1].headers['Idempotency-Key'], `funnel-wa-${LEAD}-infinity`);
  const patches = calls.filter(([u, o]) => o.method === 'PATCH');
  assert.equal(patches.length, 2);
  assert.ok(JSON.parse(patches[0][1].body).whatsapp_clicked_at);
});

test('whatsapp_click without storage still sends the email', async () => {
  delete process.env.SUPABASE_URL;
  let mails = 0;
  globalThis.fetch = async (url) => { if (String(url).includes('resend')) mails++; return new Response('{}', { status: 200 }); };
  const res = fakeRes();
  await handler(req(payload('whatsapp_click')), res);
  assert.equal(res.statusCode, 200);
  assert.equal(mails, 1);
});

test('rejects GET and junk', async () => {
  let res = fakeRes();
  await handler({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 405);
  res = fakeRes();
  await handler(req('{not json'), res);
  assert.equal(res.statusCode, 400);
});

test('email text renders for an empty brief', () => {
  const ev = parseFunnelEvent({ event: 'whatsapp_click' });
  const { subject, text } = renderFunnelEmail(ev);
  assert.match(subject, /A visitor/);
  assert.match(text, /Not stored/);
});

test('capi: unconfigured returns 204, configured relays to Graph API', async () => {
  let res = fakeRes();
  await capi({ method: 'POST', headers: {}, body: { event_name: 'Lead', event_id: 'e1' } }, res);
  assert.equal(res.statusCode, 204);
  process.env.META_PIXEL_ID = '123';
  process.env.META_CAPI_TOKEN = 'tok';
  let hit = '';
  globalThis.fetch = async (url) => { hit = String(url); return new Response('{"events_received":1}', { status: 200 }); };
  res = fakeRes();
  await capi({ method: 'POST', headers: { 'user-agent': 'x' }, body: { event_name: 'Lead', event_id: 'e1', event_source_url: 'https://arfinity.studio/brief' } }, res);
  assert.match(hit, /graph\.facebook\.com\/v\d+\.0\/123\/events/);
});

import { renderTelegram } from '../api/_lib/telegram.mjs';
import tgSetup from '../api/telegram-setup.mjs';
const TOKEN = '123456789:AAEexampleexampleexampleexample_ab';

test('telegram: pairs the chat that sent the code, saves it, and alerts on WhatsApp click', async () => {
  process.env.TELEGRAM_BOT_TOKEN = TOKEN;
  process.env.TELEGRAM_PAIR_CODE = 'ARF-TEST42';
  const calls = [];
  let saved = null;
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    calls.push([u, opts]);
    if (u.includes('/funnel_settings')) {
      if (opts.method === 'POST') { saved = JSON.parse(opts.body); return new Response('', { status: 201 }); }
      return new Response(saved ? JSON.stringify([{ value: saved.value }]) : '[]', { status: 200 });
    }
    if (u.endsWith('/getUpdates')) {
      return Response.json({ ok: true, result: [
        { update_id: 1, message: { chat: { id: 111, type: 'private' }, text: 'hello' } },
        { update_id: 2, message: { chat: { id: 222, type: 'private' }, text: '/start arf-test42' } },
      ] });
    }
    if (u.endsWith('/sendMessage')) return Response.json({ ok: true, result: {} });
    if (u.includes('resend')) return new Response('{}', { status: 200 });
    return new Response('', { status: 204 });
  };
  const res = fakeRes();
  await handler(req(payload('whatsapp_click', { lead_id: LEAD, answers: { ...payload('x').answers, brand: '@maisonnoor' } })), res);
  assert.equal(res.statusCode, 200);
  assert.equal(saved.value, '222');
  const msg = calls.find(([u]) => u.endsWith('/sendMessage'));
  const body = JSON.parse(msg[1].body);
  assert.equal(body.chat_id, '222');
  assert.match(body.text, /instagram\.com\/maisonnoor/);
  assert.match(body.text, /How to answer/);
  // second lead uses the saved chat, no getUpdates
  const before = calls.filter(([u]) => u.endsWith('/getUpdates')).length;
  await handler(req(payload('whatsapp_click', { lead_id: LEAD })), fakeRes());
  assert.equal(calls.filter(([u]) => u.endsWith('/getUpdates')).length, before);
});

test('telegram: not configured never breaks the lead', async () => {
  delete process.env.TELEGRAM_BOT_TOKEN;
  globalThis.fetch = async () => new Response('{}', { status: 200 });
  const res = fakeRes();
  await handler(req(payload('whatsapp_click', { lead_id: LEAD })), res);
  assert.equal(res.statusCode, 200);
});

test('telegram: message escapes HTML', () => {
  const ev = parseFunnelEvent(payload('whatsapp_click', { answers: { name: '<script>', brand: 'A&B' } }));
  const t = renderTelegram(ev);
  assert.ok(!t.includes('<script>'));
  assert.match(t, /A&amp;B/);
});

test('telegram-setup: reports missing token, then waiting for code', async () => {
  delete process.env.TELEGRAM_BOT_TOKEN;
  let res = fakeRes();
  await tgSetup({ method: 'GET', headers: { 'x-forwarded-for': '10.9.9.1' } }, res);
  assert.equal(JSON.parse(res.body).status, 'missing_token');
  process.env.TELEGRAM_BOT_TOKEN = TOKEN;
  process.env.TELEGRAM_PAIR_CODE = 'ARF-TEST42';
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.endsWith('/getMe')) return Response.json({ ok: true, result: { username: 'arfinity_leads_bot' } });
    if (u.endsWith('/getUpdates')) return Response.json({ ok: true, result: [] });
    return new Response('[]', { status: 200 });
  };
  res = fakeRes();
  await tgSetup({ method: 'GET', headers: { 'x-forwarded-for': '10.9.9.2' } }, res);
  const j = JSON.parse(res.body);
  assert.equal(j.status, 'waiting_for_code');
  assert.equal(j.bot, '@arfinity_leads_bot');
});

test('language: whitelisted, stored, and shown in the alerts with a reply-in hint', async () => {
  assert.equal(parseFunnelEvent(payload('quiz_complete', { lang: 'xx' })).lang, null);
  const ev = parseFunnelEvent(payload('quiz_complete', { lang: 'fa', page: 'https://www.arfinity.studio/brief/fa?utm_source=ig' }));
  assert.equal(ev.lang, 'fa');
  assert.equal(ev.page, 'https://www.arfinity.studio/brief/fa');
  const mail = renderFunnelEmail(ev, { id: LEAD });
  assert.match(mail.text, /Persian/);
  assert.match(mail.text, /reply in Persian/);
  let row;
  globalThis.fetch = async (url, opts = {}) => { row = JSON.parse(opts.body); return new Response(JSON.stringify([{ id: LEAD }]), { status: 201 }); };
  await handler(req(payload('quiz_complete', { lang: 'tr' })), fakeRes());
  assert.equal(row.lang, 'tr');
});

test('instagram: handle is cleaned from @name, name or a profile link', async () => {
  const { cleanHandle } = await import('../api/_lib/funnel.mjs');
  assert.equal(cleanHandle('@Maison.Noor'), 'maison.noor');
  assert.equal(cleanHandle('https://www.instagram.com/maison_noor/?hl=en'), 'maison_noor');
  assert.equal(cleanHandle('instagram.com/abc'), 'abc');
  assert.equal(cleanHandle('  @@x y<z>  '), 'xyz');
  assert.equal(cleanHandle(''), null);
  assert.equal(cleanHandle('@@@'), null);
  assert.equal(cleanHandle('a'.repeat(40)).length, 30);
});

test('instagram: stored in its own column and shown in the email and Telegram', async () => {
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => { calls.push([String(url), opts]); return new Response(JSON.stringify([{ id: LEAD }]), { status: 201 }); };
  const body = payload('quiz_complete', { answers: { business: 'ecom', needs: ['short'], goal: 'sales', volume: 'steady', instagram: '@Maison.Noor', brand: 'Maison Noor' } });
  const res = fakeRes();
  await handler(req(body), res);
  const row = JSON.parse(calls[0][1].body);
  assert.equal(row.instagram, 'maison.noor');
  assert.equal(row.name, null);
  const ev = parseFunnelEvent(body);
  const mail = renderFunnelEmail(ev, { id: LEAD });
  assert.match(mail.text, /Instagram: @maison\.noor · https:\/\/www\.instagram\.com\/maison\.noor\//);
  assert.match(mail.subject, /@maison\.noor/);
  assert.match(renderTelegram(ev), /<a href="https:\/\/www\.instagram\.com\/maison\.noor\/">@maison\.noor<\/a>/);
});

test('instagram: no column yet → lead is still saved, username goes in notes', async () => {
  const bodies = [];
  globalThis.fetch = async (url, opts = {}) => {
    const b = JSON.parse(opts.body);
    bodies.push(b);
    if ('instagram' in b) return new Response('{"code":"PGRST204"}', { status: 400 });
    return new Response(JSON.stringify([{ id: LEAD }]), { status: 201 });
  };
  const res = fakeRes();
  await handler(req(payload('quiz_complete', { answers: { business: 'ecom', needs: ['short'], instagram: 'maison.noor' } })), res);
  assert.equal(JSON.parse(res.body).id, LEAD);
  assert.equal(bodies.length, 2);
  assert.equal(bodies[1].notes, 'Instagram: @maison.noor');
  assert.equal('instagram' in bodies[1], false);
});

test('instagram: an empty handle sends no instagram key (works before and after the column exists)', async () => {
  const bodies = [];
  globalThis.fetch = async (url, opts = {}) => { bodies.push(JSON.parse(opts.body)); return new Response(JSON.stringify([{ id: LEAD }]), { status: 201 }); };
  await handler(req(payload('quiz_complete')), fakeRes());
  assert.equal('instagram' in bodies[0], false);
});
