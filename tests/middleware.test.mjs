import { test } from 'node:test';
import assert from 'node:assert/strict';
import middleware, { pickLang } from '../middleware.js';

test('pickLang: param > cookie > browser > country > en', () => {
  assert.equal(pickLang({ param: 'fa', cookie: 'tr', acceptLanguage: 'en' }).lang, 'fa');
  assert.equal(pickLang({ cookie: 'tr', acceptLanguage: 'fa-IR' }).lang, 'tr');
  assert.equal(pickLang({ acceptLanguage: 'fa-IR,fa;q=0.9,en;q=0.8', country: 'TR' }).lang, 'fa');
  assert.equal(pickLang({ acceptLanguage: 'tr-TR,tr;q=0.9', country: 'DE' }).lang, 'tr');
  assert.equal(pickLang({ acceptLanguage: 'en-US,en;q=0.9', country: 'TR' }).lang, 'tr');
  assert.equal(pickLang({ acceptLanguage: 'de-DE', country: 'TR' }).lang, 'en');
  assert.equal(pickLang({ acceptLanguage: 'en-US', country: 'IR' }).lang, 'fa');
  assert.equal(pickLang({ acceptLanguage: 'en-GB', country: 'GB' }).lang, 'en');
  assert.equal(pickLang({}).lang, 'en');
});

test('middleware: 307 to /brief/<lang>, keeps UTMs, drops lang', () => {
  const res = middleware(new Request('https://www.arfinity.studio/?utm_source=facebook&fbclid=abc&lang=tr', { headers: { 'accept-language': 'en' } }));
  assert.equal(res.status, 307);
  const loc = new URL(res.headers.get('location'));
  assert.equal(loc.pathname, '/brief/tr');
  assert.equal(loc.searchParams.get('utm_source'), 'facebook');
  assert.equal(loc.searchParams.get('fbclid'), 'abc');
  assert.equal(loc.searchParams.has('lang'), false);
  const res2 = middleware(new Request('https://www.arfinity.studio/brief', { headers: { 'x-vercel-ip-country': 'IR', cookie: 'a=1' } }));
  assert.equal(new URL(res2.headers.get('location')).pathname, '/brief/fa');
});

test('middleware: debug mode reports instead of redirecting', async () => {
  const res = middleware(new Request('https://www.arfinity.studio/?__lang_debug', { headers: { cookie: 'arf_lang=fa' } }));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json().then((j) => [j.lang, j.by]), ['fa', 'cookie']);
});

test('middleware: bare domain is sent to www in the same redirect', () => {
  const res = middleware(new Request('https://arfinity.studio/?utm_source=ig', { headers: { 'accept-language': 'tr-TR' } }));
  const loc = new URL(res.headers.get('location'));
  assert.equal(loc.host, 'www.arfinity.studio');
  assert.equal(loc.pathname, '/brief/tr');
  assert.equal(loc.searchParams.get('utm_source'), 'ig');
});

test('vercel.json: bare domain 308-redirects to www', async () => {
  const { readFile } = await import('node:fs/promises');
  const cfg = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
  const r = cfg.redirects.find((x) => x.has?.some((h) => h.type === 'host' && h.value === 'arfinity.studio'));
  assert.equal(r.permanent, true);
  assert.equal(r.destination, 'https://www.arfinity.studio/:path*');
});
