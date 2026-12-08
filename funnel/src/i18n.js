// The active language is fixed at build time (VITE_LANG=en|tr|fa → '@locale' alias in vite.config.js),
// so each page ships only its own words and fonts.
import L from '@locale';

export { L };
export const LANG = L.code;
export const RTL = L.dir === 'rtl';
export const LANGS = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'tr', short: 'TR', name: 'Türkçe' },
  { code: 'fa', short: 'فا', name: 'فارسی' },
];

/** Link to the same funnel in another language, keeping the ad's UTM parameters. */
export function langHref(code) {
  const qs = new URLSearchParams(location.search);
  qs.delete('lang');
  const q = qs.toString();
  return `/brief/${code}${q ? `?${q}` : ''}`;
}

/** Remembers a manual choice (read by the edge middleware on /brief) and navigates. */
export function chooseLang(code) {
  try {
    document.cookie = `arf_lang=${code}; path=/; max-age=31536000; SameSite=Lax`;
    localStorage.setItem('arf_lang', code);
  } catch (e) { /* private mode */ }
}

export function langSwitchHTML(cls = '') {
  return `<nav class="langs ${cls}" aria-label="${L.html.langAria}">${LANGS.map((l) =>
    `<a href="${langHref(l.code)}" hreflang="${l.code}" lang="${l.code}" data-lang="${l.code}" title="${l.name}"${l.code === LANG ? ' aria-current="true"' : ''}>${l.short}</a>`).join('')}</nav>`;
}

export function wireLangSwitch(root = document) {
  root.querySelectorAll('.langs a').forEach((a) => {
    a.href = langHref(a.dataset.lang);
    a.addEventListener('click', () => chooseLang(a.dataset.lang));
  });
}
