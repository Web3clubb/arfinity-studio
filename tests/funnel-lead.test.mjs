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
