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

function localeHtml() {
  return {
    name: 'arfinity-locale-html',
    async transformIndexHtml(html) {
      const { default: L } = await import(pathToFileURL(here(`src/locales/${LANG}.js`)).href);
      const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), L);
      const head = [
        `<link rel="canonical" href="${SITE}/brief/${LANG}">`,
        ...LANGS.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${SITE}/brief/${l.code}">`),
        `<link rel="alternate" hreflang="x-default" href="${SITE}/brief">`,
        `<meta property="og:url" content="${SITE}/brief/${LANG}">`,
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

export default defineConfig({
  plugins: [localeHtml(), viteSingleFile()],
  resolve: {
    alias: {
      '@locale': here(`./src/locales/${LANG}.js`),
      '@fonts': here(`./src/fonts/${LANG}.css`),
    },
  },
  build: {
    target: 'es2020',
    outDir: `dist/${LANG}`,
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 4000,
  },
});
