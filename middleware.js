// Vercel Routing Middleware: sends every visitor of / and /brief to the funnel in their language.
// Priority: ?lang= (ads can force it)  >  manual choice cookie  >  English.
// Turkish and Persian are one tap away in the language switch; that choice is remembered in the cookie.
// The query string (UTMs, fbclid) is kept, so Meta attribution survives the redirect.
// Test: https://arfinity.studio/?__lang_debug  (shows what was detected, no redirect)
export const config = { matcher: ['/', '/brief', '/brief/'] };

const LANGS = ['en', 'tr', 'fa'];
export function pickLang({ param, cookie }) {
  const p = String(param || '').toLowerCase().slice(0, 2);
  if (LANGS.includes(p)) return { lang: p, by: 'param' };
  const c = String(cookie || '').toLowerCase();
  if (LANGS.includes(c)) return { lang: c, by: 'cookie' };
  return { lang: 'en', by: 'default' };
}

function readCookie(header, name) {
  const m = String(header || '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : '';
}

export default function middleware(request) {
  const url = new URL(request.url);
  const h = request.headers;
  const input = {
    param: url.searchParams.get('lang'),
    cookie: readCookie(h.get('cookie'), 'arf_lang'),
    acceptLanguage: h.get('accept-language'),
    country: h.get('x-vercel-ip-country'),
  };
  const res = pickLang(input);
  if (url.searchParams.has('__lang_debug')) {
    return new Response(JSON.stringify({ ...res, country: input.country || null, acceptLanguage: input.acceptLanguage || null, cookie: input.cookie || null }, null, 2), {
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  url.searchParams.delete('lang');
  url.pathname = `/brief/${res.lang}`;
  // the bare domain goes straight to www (one hop; vercel.json 308-redirects every other path)
  if (url.hostname === 'arfinity.studio') url.hostname = 'www.arfinity.studio';
  return new Response(null, {
    status: 307,
    headers: { location: url.toString(), 'cache-control': 'private, no-store', vary: 'cookie' },
  });
}
