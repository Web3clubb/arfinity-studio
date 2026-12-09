// Builds the content pages (/hotels, /guides/...) from pages/src/*.html.
// Each source file starts with a JSON block in an HTML comment (title, description, path, type, dates),
// followed by the page body. Run: node pages/build.mjs  (writes the .html files at the repo root).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://www.arfinity.studio';
const ORG = `${SITE}/#organization`;
const BRIEF = '/brief/en';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const INF = '<svg viewBox="0 0 48 24" aria-hidden="true"><path d="M24 12C30 3 45 3 45 12C45 21 30 21 24 12C18 3 3 3 3 12C3 21 18 21 24 12Z" fill="none" stroke="#ff5a1f" stroke-width="3.4" stroke-linecap="round"/></svg>';

const pages = readdirSync(join(ROOT, 'pages/src')).filter((f) => f.endsWith('.html')).map((f) => {
  const raw = readFileSync(join(ROOT, 'pages/src', f), 'utf8');
  const m = raw.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\s*/);
  if (!m) throw new Error(`${f}: missing JSON header`);
  return { ...JSON.parse(m[1]), body: raw.slice(m[0].length), src: f };
});

// Official social profiles (same handle everywhere). Shown in the footer with rel="me" and listed as sameAs.
const SOCIAL = [
  { name: 'Instagram', url: 'https://www.instagram.com/arfinity.studio/' },
  { name: 'TikTok', url: 'https://www.tiktok.com/@arfinity.studio' },
];

const organization = {
  '@type': 'Organization', '@id': ORG, name: 'Arfinity Studio', alternateName: ['Arfinity', 'آرفینیتی استودیو'],
  url: `${SITE}${BRIEF}`, logo: `${SITE}/logo.png`,
  description: 'Arfinity Studio makes AI-assisted films, short-form video, YouTube edits and Meta ads for boutique hotels, hospitality and lifestyle brands.',
  sameAs: SOCIAL.map((x) => x.url),
  knowsLanguage: ['en', 'tr', 'fa'],
  contactPoint: { '@type': 'ContactPoint', contactType: 'sales', url: 'https://wa.me/905468779978', availableLanguage: ['English', 'Turkish', 'Persian'] },
};

function schema(p) {
  const url = `${SITE}${p.path}`;
  const crumbs = [{ name: 'Home', url: `${SITE}${BRIEF}` }, ...(p.crumbs || []).map((c) => ({ name: c.name, url: `${SITE}${c.path}` })), { name: p.crumb || p.h1 || p.title, url }];
  const graph = [
    organization,
    { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'Arfinity Studio', url: `${SITE}${BRIEF}`, publisher: { '@id': ORG } },
    { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })) },
  ];
  const image = { '@type': 'ImageObject', url: `${SITE}${p.image || '/og/hotels.jpg'}`, width: 1200, height: 630 };
  if (p.type === 'article') {
    graph.push({
      '@type': 'Article', '@id': `${url}#article`, headline: p.h1 || p.title, description: p.description, inLanguage: 'en',
      datePublished: p.published, dateModified: p.modified || p.published, author: { '@id': ORG }, publisher: { '@id': ORG },
      mainEntityOfPage: url, image, isPartOf: { '@id': `${SITE}/#website` },
    });
  } else {
    graph.push({ '@type': p.type === 'collection' ? 'CollectionPage' : 'WebPage', '@id': `${url}#webpage`, url, name: p.title, description: p.description, inLanguage: 'en', isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': ORG }, primaryImageOfPage: image });
  }
  for (const v of p.videos || []) graph.push({ '@type': 'VideoObject', name: v.name, description: v.description, thumbnailUrl: `${SITE}${v.poster}`, contentUrl: `${SITE}${v.src}`, uploadDate: p.published, duration: v.duration, inLanguage: 'en', publisher: { '@id': ORG }, isPartOf: { '@id': `${url}#article` } });
  for (const s of p.services || []) graph.push({ '@type': 'Service', name: s.name, description: s.description, serviceType: s.serviceType || s.name, audience: s.audience ? { '@type': 'BusinessAudience', name: s.audience } : undefined, provider: { '@id': ORG } });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

const CTA = `<aside class="cta">
      <h2>Want this for your property?</h2>
      <p>Answer five quick questions (about 60 seconds). We reply on WhatsApp with a matched plan, in English, Turkish or Persian.</p>
      <a class="btn" href="${BRIEF}">Start your 60-second brief</a>
    </aside>`;

// Wide layout for showcase pages: the body brings its own hero (with the h1), sections and .wrap blocks.
function showcaseMain(p, crumbs) {
  return `<main class="sx">
    <div class="wrap">${crumbs}</div>
    <article>
${p.body.trim()}
    </article>
    <div class="wrap">${CTA}</div>
  </main>`;
}

function layout(p) {
  const url = `${SITE}${p.path}`;
  const img = `${SITE}${p.image || '/og/hotels.jpg'}`;
  const nav = [['/hotels', 'For hotels'], ['/work/azure-house', 'Showcase'], ['/guides', 'Guides']].map(([h, t]) => `<a href="${h}"${p.path === h ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const crumbs = p.crumbs ? `<p class="crumbs">${p.crumbs.map((c) => `<a href="${c.path}">${esc(c.name)}</a> / `).join('')}${esc(p.crumb || p.h1)}</p>` : '';
  const meta = p.type === 'article' ? `<p class="meta">By Arfinity Studio · Published <time datetime="${p.published}">${new Date(p.published).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time>${p.modified && p.modified !== p.published ? ` · Updated <time datetime="${p.modified}">${p.modified}</time>` : ''}</p>` : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(p.title)}</title>
  <meta name="description" content="${esc(p.description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="${p.type === 'article' ? 'article' : 'website'}">
  <meta property="og:site_name" content="Arfinity Studio">
  <meta property="og:title" content="${esc(p.ogTitle || p.title)}">
  <meta property="og:description" content="${esc(p.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${img}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="en_US">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${img}">
  <meta name="theme-color" content="#09090a">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="preload" href="/site/fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/site/site.css">
  <script type="application/ld+json">${schema(p)}</script>${p.showcase ? '\n  <script src="/site/showcase.js" defer></script>' : ''}
  <script src="/site/consent.js" defer></script>
</head>
<body data-page="${p.path.slice(1)}">
  <header class="top"><div class="wrap">
    <a class="brand" href="/hotels">${INF}<span>Arfinity<b>Studio</b></span></a>
    <nav class="nav" aria-label="Main">${nav}<a class="btn" href="${BRIEF}">Start your brief</a></nav>
  </div></header>
  ${p.showcase ? showcaseMain(p, crumbs) : `<main class="wrap">
    ${crumbs}
    <article>
      <h1>${esc(p.h1 || p.title)}</h1>
      ${meta}
${p.body.trim()}
    </article>
    ${p.noCta ? '' : CTA}
  </main>`}
  <footer class="foot"><div class="wrap">
    <span>© ${new Date().getFullYear()} Arfinity Studio · AI-assisted films and content for hotels and lifestyle brands</span>
    <span><a href="/hotels">For hotels</a> · <a href="/work/azure-house">Showcase</a> · <a href="/guides">Guides</a> · ${SOCIAL.map((x) => `<a href="${x.url}" rel="me noopener">${x.name}</a>`).join(' · ')} · <a href="https://wa.me/905468779978">WhatsApp</a> · <a href="/privacy">Privacy</a></span>
  </div></footer>
</body>
</html>
`;
}

for (const p of pages) {
  const out = join(ROOT, p.path === '/guides' ? 'guides/index.html' : `${p.path.slice(1)}.html`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, layout(p));
  console.log(`${p.src} -> ${out.replace(ROOT + '/', '')}`);
}
