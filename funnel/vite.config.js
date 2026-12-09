import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// One self-contained HTML per language (JS, CSS and fonts inlined):
//   VITE_LANG=en|tr|fa vite build  →  dist/<lang>/index.html
// `npm run build` builds all three. Words live in src/locales/<lang>.js.
const LANG = process.env.VITE_LANG || 'en';
const SITE = 'https://www.arfinity.studio';
const LANGS = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'tr', short: 'TR', name: 'Türkçe' },
  { code: 'fa', short: 'فا', name: 'فارسی' },
];
const ROOT = process.cwd();
const here = (p) => resolve(ROOT, p);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Structured data (Organization + WebSite + this language's WebPage + the three services). Facts only.
// Keep the Organization in step with pages/build.mjs (same @id, description, logo and sameAs).
const ORG = `${SITE}/#organization`;
function jsonLd(L) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': ORG,
        name: 'Arfinity Studio',
        alternateName: ['Arfinity', 'آرفینیتی استودیو'],
        url: `${SITE}/brief/en`,
        logo: `${SITE}/logo.png`,
        description: 'Arfinity Studio makes AI-assisted films, short-form video, YouTube edits and Meta ads for boutique hotels, hospitality and lifestyle brands.',
        sameAs: ['https://www.instagram.com/arfinity.studio/', 'https://www.tiktok.com/@arfinity.studio'],
        knowsLanguage: LANGS.map((l) => l.code),
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'sales',
          url: 'https://wa.me/905468779978',
          availableLanguage: ['English', 'Turkish', 'Persian'],
        },
      },
      { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'Arfinity Studio', url: `${SITE}/brief/en`, inLanguage: LANGS.map((l) => l.code), publisher: { '@id': ORG } },
      {
        '@type': 'WebPage',
        '@id': `${SITE}/brief/${LANG}#webpage`,
        url: `${SITE}/brief/${LANG}`,
        name: L.html.title,
        description: L.html.description,
        inLanguage: LANG,
        isPartOf: { '@id': `${SITE}/#website` },
        about: { '@id': ORG },
        primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE}/og/brief-${LANG}.jpg`, width: 1200, height: 630 },
      },
      { '@type': 'Service', name: 'Short-form video production', description: 'Reels, TikToks and Shorts for Instagram, TikTok, YouTube Shorts, Facebook and LinkedIn.', provider: { '@id': ORG } },
      { '@type': 'Service', name: 'Long-form YouTube editing', description: 'Story and pacing, retention cuts, thumbnails and titles for YouTube videos.', provider: { '@id': ORG } },
      { '@type': 'Service', name: 'Meta ads management', description: 'Creative, targeting, testing and reporting for Meta (Facebook and Instagram) ads.', provider: { '@id': ORG } },
    ],
  });
}

function localeHtml() {
  return {
    name: 'arfinity-locale-html',
    async transformIndexHtml(html) {
      const { default: L } = await import(pathToFileURL(here(`src/locales/${LANG}.js`)).href);
      const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), L);
      const head = [
        `<link rel="canonical" href="${SITE}/brief/${LANG}">`,
        ...LANGS.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${SITE}/brief/${l.code}">`),
        `<link rel="alternate" hreflang="x-default" href="${SITE}/brief/en">`,
        `<meta property="og:url" content="${SITE}/brief/${LANG}">`,
        `<meta property="og:site_name" content="Arfinity Studio">`,
        `<meta property="og:image" content="${SITE}/og/brief-${LANG}.jpg">`,
        `<meta property="og:image:type" content="image/jpeg">`,
        `<meta property="og:image:width" content="1200">`,
        `<meta property="og:image:height" content="630">`,
        `<meta property="og:image:alt" content="${esc(L.html.ogImageAlt)}">`,
        `<meta name="twitter:card" content="summary_large_image">`,
        `<meta name="twitter:title" content="${esc(L.html.ogTitle)}">`,
        `<meta name="twitter:description" content="${esc(L.html.ogDesc)}">`,
        `<meta name="twitter:image" content="${SITE}/og/brief-${LANG}.jpg">`,
        `<link rel="icon" href="/favicon.ico" sizes="48x48">`,
        `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
        `<script type="application/ld+json">${jsonLd(L).replace(/</g, '\\u003c')}</script>`,
      ].join('\n  ');
      const langs = `<nav class="langs" aria-label="${esc(L.html.langAria)}">${LANGS.map((l) =>
        `<a href="/brief/${l.code}" hreflang="${l.code}" lang="${l.code}" data-lang="${l.code}" title="${l.name}"${l.code === LANG ? ' aria-current="true"' : ''}>${l.short}</a>`).join('')}</nav>`;
      return html
        .replace('%%head%%', head)
        .replace(/%%langs%%/g, langs)
        .replace(/%%([\w.]+)%%/g, (m, key) => {
          const v = get(key);
          if (v == null || typeof v === 'object') throw new Error(`[locale ${LANG}] missing html token ${key}`);
          return esc(v);
        });
    },
  };
}

// The intro waits up to 1.2 s for fonts (src/main.js), so the headline font is preloaded.
function preloadDisplayFont() {
  return {
    name: 'arfinity-preload-font',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const font = Object.keys(ctx.bundle || {}).find((f) => /bricolage-grotesque-latin-standard.*\.woff2$/.test(f));
        if (!font) return html;
        return html.replace('</title>', `</title>\n  <link rel="preload" href="/${font}" as="font" type="font/woff2" crossorigin>`);
      },
    },
  };
}

// Everything is inlined except fonts: they ship as hashed files in /fonts/ (served with a one-year cache),
// so each page's HTML is smaller and the other languages and repeat visits reuse them.
// The singlefile plugin's own config would inline everything, so its settings are given here instead.
const build = {
  target: 'es2020',
  outDir: `dist/${LANG}`,
  emptyOutDir: true,
  assetsDir: 'fonts',
  assetsInlineLimit: (file) => !file.endsWith('.woff2'),
  cssCodeSplit: false,
  chunkSizeWarningLimit: 100_000_000,
};

export default defineConfig({
  base: '/',
  plugins: [localeHtml(), preloadDisplayFont(), viteSingleFile({ overrideConfig: { base: '/', build } })],
  resolve: {
    alias: {
      '@locale': here(`./src/locales/${LANG}.js`),
      '@fonts': here(`./src/fonts/${LANG}.css`),
    },
  },
  build,
});
