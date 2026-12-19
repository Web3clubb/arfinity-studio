// Quiz → "building your engine" scan → package result → WhatsApp.
import gsap from 'gsap';
import { recommend } from './config.js';
import { attribution } from './track.js';
import { L, LANG, RTL, langSwitchHTML, wireLangSwitch } from './i18n.js';

const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  pin: '<path d="M12 21s-6-5.3-6-11a6 6 0 1 1 12 0c0 5.7-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
  bag: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-3.8 4-5.5 7-5.5s5.8 1.7 7 5.5"/>',
  brief: '<rect x="3.5" y="7" width="17" height="12" rx="2"/><path d="M9 7V5h6v2M3.5 12h17"/>',
  spark: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6.3 6.3l2.8 2.8M14.9 14.9l2.8 2.8M17.7 6.3l-2.8 2.8M9.1 14.9l-2.8 2.8"/>',
  short: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 9.5l3 2-3 2z"/>',
  long: '<rect x="2.5" y="4.5" width="19" height="12" rx="2.5"/><path d="M10.5 8l4 2.5-4 2.5zM2.5 20h19"/>',
  ads: '<path d="M4 20v-7M9.3 20V9.5M14.6 20v-4.5M20 20V4M15 4h5v5"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  users: '<circle cx="9" cy="9" r="3"/><circle cx="17" cy="10" r="2.3"/><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5M15 14.6c2.6-.3 4.6 1 5.5 4"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/>',
  one: '<rect x="4" y="13" width="4" height="7" rx="1"/>',
  two: '<rect x="4" y="13" width="4" height="7" rx="1"/><rect x="10" y="9" width="4" height="11" rx="1"/>',
  three: '<rect x="4" y="13" width="4" height="7" rx="1"/><rect x="10" y="9" width="4" height="11" rx="1"/><rect x="16" y="4" width="4" height="16" rx="1"/>',
};
const TICK = I('<path d="M5 12.5l4.5 4.5L19 7.5"/>');
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true" class="arr"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const WA = '<svg viewBox="0 0 24 24" aria-hidden="true" class="wa-ico"><path d="M12 2.8a9.2 9.2 0 0 0-7.9 13.9L2.9 21.2l4.6-1.2A9.2 9.2 0 1 0 12 2.8z" fill="currentColor"/><path d="M9.1 7.6c-.3-.6-.5-.6-.8-.6h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.4c.2.2 2.3 3.6 5.6 4.9 2.8 1.1 3.3.9 3.9.8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.4l-2-1c-.3-.1-.5-.1-.7.1l-.9 1.2c-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.6.3-.5c.1-.2 0-.4 0-.5l-.9-2.3z" fill="#25d366"/></svg>';

const pad = (n) => L.num(String(n).padStart(2, '0'));
const U = L.ui;
const DIRX = RTL ? -1 : 1; // mirror the 3D framing and slide-ins for right-to-left
// Instagram username from whatever was typed or pasted: @name, name, or an instagram.com link.
export const cleanHandle = (s) => String(s || '').trim()
  .replace(/^(https?:\/\/)?(www\.)?(instagram\.com|instagr\.am)\//i, '')
  .replace(/[/?#].*$/, '').replace(/^@+/, '')
  .replace(/[^A-Za-z0-9._]/g, '').toLowerCase().slice(0, 30);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PLATFORMS = U.platforms;

export function createFunnel({ engine, audio, config, track, setStage, flash }) {
  const P = engine ? engine.p : null;
  const steps = config.quiz;
  const quizEl = document.getElementById('quiz');
  const bodyEl = quizEl.querySelector('#qBody');
  const nextBtn = quizEl.querySelector('#qNext');
  const backBtn = quizEl.querySelector('#qBack');
  const countEl = quizEl.querySelector('#qCount');
  const progEl = quizEl.querySelector('#qProgress');
  const scanEl = document.getElementById('scan');
  const resultEl = document.getElementById('result');

  progEl.innerHTML = steps.map(() => '<i><b></b></i>').join('');
  const segs = [...progEl.children];

  const answers = { business: null, needs: [], goal: null, volume: null, instagram: '', brand: '' };
  let step = 0;
  let busy = false;
  let autoT = 0;
  let recId = null;
  let chosen = null;

  const q = () => steps[step];
  const label = (qid, id) => {
    const s = steps.find((x) => x.id === qid);
    const o = s && s.options && s.options.find((x) => x.id === id);
    return o ? o.label : '';
  };

  // ── engine choreography ──
  function look(kind, extra = {}) {
    if (!P) return;
    const port = engine.portrait;
    const V = {
      quiz: port ? { camX: 0, camY: -1, camZ: 19, lookX: 0, lookY: -1, offY: 6.5, rotY: 0 } : { camX: 0, camY: 0.5, camZ: 22, lookX: 0, lookY: 0, offX: 7.4, rotY: -0.42 },
      scan: port ? { camX: 0, camY: 0, camZ: 12, lookX: 0, lookY: 0, offY: 0, rotY: 0 } : { camX: 0, camY: 0.5, camZ: 13, lookX: 0, lookY: 0, offX: 0, rotY: 0 },
      result: port ? { camX: 0, camY: -1, camZ: 19, lookX: 0, lookY: -1, offY: 7, rotY: 0 } : { camX: 0, camY: 0.5, camZ: 22, lookX: 0, lookY: 0, offX: 7.8, rotY: -0.42 },
    }[kind];
    if (V.offX) V.offX *= DIRX;
    if (V.rotY) V.rotY *= DIRX;
    gsap.to(P, {
      rotX: 0, twist: 0.35, ...V, aberr: 0.12, bloom: 0.9, warp: 0, draw: 1, head: 0, dust: 0.45, vig: 1,
      duration: 1.6, ease: 'power3.inOut', overwrite: 'auto', ...extra,
    });
  }
  function applyFocus() {
    if (!P) return;
    const n = new Set(answers.needs);
    const any = n.has('short') || n.has('long') || n.has('ads');
    const f = (k) => (!any ? (answers.needs.length ? 1 : 0.6) : n.has(k) ? 1 : 0.16);
    gsap.to(P, { focusV: f('short'), focusW: f('long'), focusA: f('ads'), duration: 0.8, ease: 'power2.out', overwrite: 'auto' });
  }
  function grow() {
    if (!P) return;
    const done = [answers.business, answers.needs.length, answers.goal, answers.volume].filter(Boolean).length;
    gsap.to(P, { density: 0.3 + 0.175 * done, speed: 0.025 + 0.006 * done, duration: 1.2, ease: 'power2.out' });
  }

  // ── quiz rendering ──
  function optionsHTML(s, i) {
    const multi = s.type === 'multi';
    const isOn = (o) => (multi ? answers[s.id].includes(o.id) : answers[s.id] === o.id);
    return `
      <p class="kicker mono">${U.q(pad(i + 1))} · ${esc(s.kicker)}</p>
      <h2 class="q-title">${esc(s.title)}</h2>
      <p class="q-hint">${esc(s.hint)}</p>
      <div class="opts" role="${multi ? 'group' : 'radiogroup'}" aria-label="${esc(s.title)}">
        ${s.options.map((o, k) => `
          <button type="button" class="opt" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${isOn(o)}" data-id="${o.id}">
            <span class="opt-k mono">${k + 1}</span>
            <span class="opt-ico">${I(ICONS[o.icon] || '')}</span>
            <span class="opt-t"><b>${esc(o.label)}</b><small>${esc(o.desc)}</small></span>
            <span class="opt-tick">${TICK}</span>
          </button>`).join('')}
      </div>`;
  }
  function textHTML(s, i) {
    return `
      <p class="kicker mono">${U.q(pad(i + 1))} · ${esc(s.kicker)}</p>
      <h2 class="q-title">${esc(s.title)}</h2>
      <p class="q-hint">${esc(s.hint)}</p>
      <label class="q-field">
        <span class="sr">${esc(s.title)}</span>
        <input id="qName" type="text" dir="ltr" maxlength="80" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="email" placeholder="${esc(s.placeholder || '')}" value="${esc(answers.instagram ? `@${answers.instagram}` : '')}">
        <span class="q-field-line"></span>
      </label>
      <label class="q-field q-field--sm">
        <span class="sr">${esc(s.brandAria)}</span>
        <input id="qBrand" type="text" dir="auto" maxlength="60" autocomplete="organization" placeholder="${esc(s.placeholder2 || '')}" value="${esc(answers.brand)}">
        <span class="q-field-line"></span>
      </label>
      <button type="button" class="link q-skip" id="qSkipName">${esc(s.skip)} ${ARROW}</button>`;
  }

  function renderStep(dir = 1) {
    const s = q();
    countEl.textContent = `${pad(step + 1)} / ${pad(steps.length)}`;
    segs.forEach((el, k) => {
      el.classList.toggle('is-done', k < step);
      el.classList.toggle('is-now', k === step);
    });
    progEl.setAttribute('aria-valuenow', String(step + 1));
    backBtn.style.visibility = step === 0 ? 'hidden' : 'visible';

    const el = document.createElement('div');
    el.className = 'q-step';
    el.innerHTML = s.type === 'text' ? textHTML(s, step) : optionsHTML(s, step);

    const old = bodyEl.querySelector('.q-step:not(.is-leaving)');
    if (old) {
      old.classList.add('is-leaving');
      gsap.to(old, { autoAlpha: 0, x: -36 * dir, duration: 0.28, ease: 'power2.in', onComplete: () => old.remove() });
    }
    bodyEl.appendChild(el);
    const d = old ? 0.2 : 0.05;
    gsap.from(el.querySelectorAll('.kicker, .q-title, .q-hint'), { autoAlpha: 0, y: 20, duration: 0.6, stagger: 0.06, ease: 'power3.out', delay: d });
    gsap.from(el.querySelectorAll('.opt, .q-field, .q-skip'), { autoAlpha: 0, x: 28 * dir, duration: 0.55, stagger: 0.05, ease: 'power3.out', delay: d + 0.1 });

    el.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => choose(b.dataset.id)));
    const input = el.querySelector('#qName');
    if (input) {
      input.addEventListener('input', () => { answers.instagram = input.value; });
      const brandIn = el.querySelector('#qBrand');
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (brandIn && !brandIn.value) brandIn.focus(); else next(); } });
      if (brandIn) {
        brandIn.addEventListener('input', () => { answers.brand = brandIn.value; });
        brandIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); next(); } });
      }
      el.querySelector('#qSkipName').addEventListener('click', () => { answers.instagram = ''; answers.brand = ''; next(); });
      if (matchMedia('(pointer: fine)').matches) setTimeout(() => input.focus({ preventScroll: true }), 450);
    }
    updateNext();
  }

  function updateNext() {
    const s = q();
    const multi = s.type === 'multi';
    const text = s.type === 'text';
    nextBtn.hidden = !(multi || text);
    nextBtn.disabled = multi ? answers[s.id].length === 0 : false;
    nextBtn.querySelector('span').textContent = text ? s.build : L.html.cont;
  }

  function paint() {
    const s = q();
    bodyEl.querySelectorAll('.q-step:not(.is-leaving) .opt').forEach((b) => {
      const on = s.type === 'multi' ? answers[s.id].includes(b.dataset.id) : answers[s.id] === b.dataset.id;
      b.setAttribute('aria-checked', String(on));
    });
  }

  function choose(id) {
    if (busy) return;
    const s = q();
    if (s.type === 'single') {
      answers[s.id] = id;
      paint();
      audio.hit('select');
      if (engine) engine.pulse(0.35);
      grow();
      clearTimeout(autoT);
      autoT = setTimeout(next, 420);
    } else if (s.type === 'multi') {
      const opt = s.options.find((o) => o.id === id);
      let arr = answers[s.id];
      if (opt.exclusive) arr = arr.includes(id) ? [] : [id];
      else {
        arr = arr.filter((x) => !(s.options.find((o) => o.id === x) || {}).exclusive);
        arr = arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];
      }
      answers[s.id] = arr;
      paint();
      audio.hit('tick');
      if (engine) engine.pulse(0.25);
      if (s.id === 'needs') applyFocus();
      grow();
      updateNext();
    }
  }

  function next() {
    if (busy) return;
    clearTimeout(autoT);
    const s = q();
    if (s.type === 'multi' && !answers[s.id].length) return;
    if (s.type === 'single' && !answers[s.id]) return;
    if (s.type === 'text') {
      answers.instagram = cleanHandle(answers.instagram);
      answers.brand = answers.brand.replace(/[^\p{L}\p{M}\p{N}\s@&'.\u200c_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60);
    }
    track('quiz_step', { step: step + 1, question: s.id });
    if (step < steps.length - 1) {
      step++;
      renderStep(1);
    } else {
      finish();
    }
  }
  function back() {
    if (busy || step === 0) return;
    clearTimeout(autoT);
    step--;
    renderStep(-1);
  }
  nextBtn.addEventListener('click', next);
  backBtn.addEventListener('click', back);

  window.addEventListener('keydown', (e) => {
    const stage = document.body.dataset.stage;
    if (stage !== 'quiz' || busy) return;
    const inInput = e.target && e.target.tagName === 'INPUT';
    if (!inInput && /^[1-9]$/.test(e.key)) {
      const b = bodyEl.querySelectorAll('.q-step:not(.is-leaving) .opt')[Number(e.key) - 1];
      if (b) { b.click(); b.focus({ preventScroll: true }); }
    } else if (e.key === 'Enter' && !inInput && q().type === 'multi') {
      if (!e.target.classList || !e.target.classList.contains('opt')) next();
    } else if (!inInput && (e.key === 'Backspace' || e.key === (RTL ? 'ArrowRight' : 'ArrowLeft'))) {
      back();
    }
  });

  // ── scan ("building your engine") ──
  function scan() {
    return new Promise((resolve) => {
      setStage('scan');
      const plats = [...new Set(answers.needs.flatMap((n) => PLATFORMS[n] || []))];
      const lines = [
        U.scanRead,
        `${U.scanMap}${plats.length ? plats.join(' · ') : U.scanMapDefault}`,
        `${U.scanSize}${label('volume', answers.volume) || U.scanSizeDefault}`,
        U.scanMatch,
      ];
      const list = scanEl.querySelector('#scanList');
      list.innerHTML = lines.map((l) => `<li><span class="sc-ico"><i class="spin"></i>${TICK}</span><span>${esc(l)}</span></li>`).join('');
      const items = [...list.children];
      const bar = scanEl.querySelector('.scan-bar i');
      audio.hit('riser');
      if (P) {
        look('scan', { duration: 2.4, ease: 'power2.inOut' });
        gsap.to(P, { speed: 0.12, warp: 0.6, aberr: 0.7, twist: 0.8, density: 1, focusV: 1, focusW: 1, focusA: 1, duration: 2.4, ease: 'power2.in', overwrite: false });
      }
      const tl = gsap.timeline({ onComplete: resolve });
      tl.fromTo(scanEl.querySelector('.scan-box'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out' }, 0)
        .fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 2.7, ease: 'power1.inOut' }, 0);
      items.forEach((li, k) => {
        tl.fromTo(li, { autoAlpha: 0, x: -12 * DIRX }, { autoAlpha: 1, x: 0, duration: 0.35, ease: 'power2.out' }, 0.15 + k * 0.6)
          .call(() => { li.classList.add('is-done'); audio.hit('tick'); }, null, 0.55 + k * 0.6);
      });
      tl.to(scanEl.querySelector('.scan-box'), { autoAlpha: 0, y: -16, duration: 0.3, ease: 'power2.in' }, 2.85);
    });
  }

  async function finish() {
    busy = true;
    recId = recommend(answers);
    track('quiz_complete', { package: recId, business: answers.business || '', goal: answers.goal || '', volume: answers.volume || '' });
    sendLead('quiz_complete', recId);
    await scan();
    flash(0.6);
    audio.hit('boom');
    if (engine) engine.pulse(1.4);
    showResult(recId);
    busy = false;
  }

  // ── result ──
  function buildMessage(pk) {
    const M = L.msg;
    const needs = answers.needs.map((n) => label('needs', n)).join(LANG === 'fa' ? '، ' : ', ');
    return [
      M.hi(config.brand, answers.instagram ? `@${answers.instagram}` : '', answers.brand),
      M.interested(pk.name),
      '',
      `• ${M.business}: ${label('business', answers.business) || '—'}`,
      `• ${M.needs}: ${needs || '—'}`,
      `• ${M.goal}: ${label('goal', answers.goal) || '—'}`,
      `• ${M.volume}: ${label('volume', answers.volume) || '—'}`,
      '',
      M.closing,
      ...refLine(),
    ].join('\n');
  }
  // short ad reference so you know which campaign/ad brought this chat
  function refLine() {
    const a = attribution();
    const ref = [a.utm_campaign, a.utm_content].filter(Boolean).join(' / ');
    return ref ? ['', `${L.msg.ref}: ${ref}`] : [];
  }
  function waLink(text) {
    const n = (config.whatsappNumber || '').replace(/\D/g, '');
    return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
  }

  function showResult(id) {
    setStage('result');
    const pk = config.packages;
    resultEl.innerHTML = `
      <div class="r-wrap">
        <article class="r-card" aria-labelledby="rName">
          <h2 class="kicker mono"><i class="live"></i>${esc(U.engineReady)}${answers.instagram ? ` · <span dir="ltr">@${esc(answers.instagram)}</span>` : ''}<span class="k-long">&nbsp;${esc(U.matchIn)}</span></h2>
          <div class="r-tabs" role="tablist" aria-label="${esc(U.packagesAria)}">
            ${pk.map((p) => `<button type="button" role="tab" class="r-tab" data-id="${p.id}" aria-selected="false"><span lang="en">${esc(p.name)}</span>${p.id === id ? `<em>${esc(U.best)}</em>` : ''}</button>`).join('')}
          </div>
          <div class="r-pkg" id="rPkg" role="tabpanel"></div>
          <div class="r-cta">
            <a class="btn btn--wa" id="waBtn" href="#" target="_blank" rel="noopener noreferrer">${WA}<span><span class="wa-long">${esc(U.waLong)}</span><span class="wa-short">${esc(U.waShort)}</span></span>${ARROW}</a>
            <p class="r-micro" id="waMicro">${esc(U.waMicro)}</p>
            <div class="r-links">
              <button type="button" class="link" id="copyMsg">${esc(U.copy)}</button>
              <span aria-hidden="true">·</span>
              <button type="button" class="link" id="retake">${esc(U.retake)}</button>
              ${langSwitchHTML('langs--inline')}
            </div>
          </div>
        </article>
      </div>
`;

    resultEl.querySelectorAll('.r-tab').forEach((t) => t.addEventListener('click', () => { audio.hit('tick'); renderPkg(t.dataset.id, true); }));
    const wa = resultEl.querySelector('#waBtn');
    wa.addEventListener('click', () => {
      const p = config.packages.find((x) => x.id === chosen);
      track('whatsapp_click', { package: chosen });
      sendLead('whatsapp_click', chosen);
      audio.hit('chime');
      resultEl.querySelector('#waMicro').textContent = U.waOpened(p.name);
    });
    resultEl.querySelector('#copyMsg').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const text = buildMessage(config.packages.find((x) => x.id === chosen));
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (err) {
        try {
          const ta = document.createElement('textarea');
          ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove();
        } catch (err2) { ok = false; }
      }
      btn.textContent = ok ? U.copied : U.copyBlocked;
      setTimeout(() => (btn.textContent = U.copy), 2200);
    });
    resultEl.querySelector('#retake').addEventListener('click', restart);
    wireLangSwitch(resultEl);

    renderPkg(id, false);
    look('result');
    applyFocus();
    if (P) gsap.to(P, { density: 1, speed: 0.04, duration: 1.4, ease: 'power2.out' });
    audio.hit('chime');
    audio.setEnergy(0.8);

    gsap.from(resultEl.querySelectorAll('.r-card > *'), { autoAlpha: 0, y: 26, duration: 0.8, stagger: 0.08, ease: 'power3.out', delay: 0.15 });
    resultEl.scrollTop = 0;
  }

  function renderPkg(id, animate) {
    chosen = id;
    const p = config.packages.find((x) => x.id === id);
    resultEl.querySelectorAll('.r-tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.id === id)));
    const brief = [
      [U.briefKeys.business, label('business', answers.business)],
      [U.briefKeys.needs, answers.needs.map((n) => label('needs', n)).join(' + ')],
      [U.briefKeys.goal, label('goal', answers.goal)],
      [U.briefKeys.volume, label('volume', answers.volume)],
    ].filter((r) => r[1]);
    const el = resultEl.querySelector('#rPkg');
    el.innerHTML = `
      <h3 class="r-name" id="rName" lang="en">${esc(p.name)}</h3>
      <p class="r-tag">${esc(p.tagline)}${id !== recId ? ` <span class="r-note">${esc(U.ourMatch(config.packages.find((x) => x.id === recId).name))}</span>` : ''}</p>
      <ul class="r-chips" aria-label="${esc(U.yourBrief)}"><li class="r-chips-k">${esc(U.yourBrief)}</li>${brief.map(([k, v]) => `<li title="${k}">${esc(v)}</li>`).join('')}</ul>
      <section class="r-grid">
        <h4 class="mono">${esc(U.inside)}</h4>
        <ul class="r-inside">${p.items.map((x) => `<li>${TICK}<span>${esc(x)}</span></li>`).join('')}</ul>
      </section>`;
    resultEl.querySelector('#waBtn').href = waLink(buildMessage(p));
    if (animate) gsap.from(el.children, { autoAlpha: 0, y: 14, duration: 0.5, stagger: 0.05, ease: 'power3.out' });
  }

  function restart() {
    Object.assign(answers, { business: null, needs: [], goal: null, volume: null, instagram: '', brand: '' });
    leadId = '';
    step = 0;
    audio.setEnergy(0.6);
    start(true);
  }

  // ── lead webhook ──
  let leadId = '';
  function sendLead(event, pkgId) {
    const payload = {
      event,
      package: pkgId || '',
      lead_id: leadId,
      visitor_id: (() => { try { return localStorage.getItem('arf_vid') || ''; } catch (e) { return ''; } })(),
      answers: {
        business: answers.business || '',
        needs: answers.needs.slice(),
        goal: answers.goal || '',
        volume: answers.volume || '',
        instagram: answers.instagram || '',
        brand: answers.brand || '',
      },
      attribution: attribution(),
      page: location.href,
      lang: LANG,
    };
    // same-origin lead store + email summary (only when served over http/s)
    if (config.leadEndpoint && /^https?:$/.test(location.protocol)) {
      try {
        fetch(config.leadEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          keepalive: true,
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => { if (j && j.id && event === 'quiz_complete') leadId = j.id; })
          .catch(() => {});
      } catch (e) { /* never block the funnel */ }
    }
    if (!config.leadWebhook) return;
    try {
      const body = new URLSearchParams({
        event,
        package: pkgId || '',
        instagram: answers.instagram ? `@${answers.instagram}` : '',
        brand: answers.brand || '',
        business: label('business', answers.business),
        needs: answers.needs.map((n) => label('needs', n)).join(', '),
        goal: label('goal', answers.goal),
        volume: label('volume', answers.volume),
        page: location.href,
        lang: LANG,
        ...attribution(),
        time: new Date().toISOString(),
      });
      fetch(config.leadWebhook, { method: 'POST', mode: 'no-cors', body, keepalive: true }).catch(() => {});
    } catch (e) { /* never block the funnel */ }
  }

  function start(again = false) {
    setStage('quiz');
    bodyEl.innerHTML = '';
    if (P) gsap.to(P, { density: 0.3, speed: 0.025, focusV: 0.6, focusW: 0.6, focusA: 0.6, duration: 1.2, ease: 'power2.out' });
    look('quiz');
    gsap.fromTo(quizEl.querySelectorAll('.q-top, .q-foot'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, delay: 0.1 });
    renderStep(1);
    if (!again) track('quiz_start');
  }

  window.addEventListener('resize', () => {
    const st = document.body.dataset.stage;
    if (st === 'quiz' || st === 'result') look(st, { duration: 0.8 });
  });

  return {
    start,
    // used by ?debug only
    _debugResult(a) { Object.assign(answers, a); recId = recommend(answers); setStage('result'); showResult(recId); },
  };
}
