// Cookie consent for the Meta Pixel + Conversions API (KVKK / GDPR / Sri Lanka PDPA).
// Nothing is sent to Meta until the visitor taps Accept. The choice is shared with the
// content pages (/hotels, /work/...) through localStorage key 'arf_consent'.
import { LANG } from './i18n.js';

const KEY = 'arf_consent';
const T = {
  en: { msg: 'We use cookies (Meta Pixel) to measure our ads and show them again to people who visited. Your choice.', yes: 'Accept', no: 'Decline', privacy: 'Privacy' },
  tr: { msg: 'Reklamlarımızı ölçmek ve sitemizi ziyaret edenlere tekrar göstermek için çerez (Meta Pixel) kullanıyoruz. Seçim sizin.', yes: 'Kabul et', no: 'Reddet', privacy: 'Gizlilik' },
  fa: { msg: 'ما برای سنجش تبلیغات و نمایش دوباره‌ی آن به بازدیدکنندگان از کوکی (Meta Pixel) استفاده می‌کنیم. انتخاب با شماست.', yes: 'قبول', no: 'رد', privacy: 'حریم خصوصی' },
};
const listeners = [];

export function consent() {
  try { const v = localStorage.getItem(KEY); return v === 'granted' || v === 'denied' ? v : null; } catch (e) { return null; }
}
export function onConsent(cb) { listeners.push(cb); }

function decide(v) {
  try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: ask again next visit */ }
  listeners.forEach((cb) => { try { cb(v); } catch (e) { /* noop */ } });
}

export function showConsentBanner() {
  if (consent()) return;
  const t = T[LANG] || T.en;
  const el = document.createElement('div');
  el.className = 'consent';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', t.privacy);
  el.innerHTML = `<p>${t.msg} <a href="/privacy" target="_blank" rel="noopener">${t.privacy}</a></p>
    <div class="consent-btns"><button type="button" class="consent-no">${t.no}</button><button type="button" class="consent-yes">${t.yes}</button></div>`;
  const close = (v) => { decide(v); el.remove(); };
  el.querySelector('.consent-yes').addEventListener('click', () => close('granted'));
  el.querySelector('.consent-no').addEventListener('click', () => close('denied'));
  document.body.appendChild(el);
}
