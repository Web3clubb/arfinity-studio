import './style.css';
import gsap from 'gsap';
import { CONFIG } from './config.js';
import { createEngine } from './engine.js';
import { audio } from './audio.js';
import { createIntro } from './intro.js';
import { createFunnel } from './funnel.js';
import { track } from './track.js';
import { showConsentBanner } from './consent.js';
import { L, wireLangSwitch } from './i18n.js';
import '@fonts';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STAGES = ['intro', 'quiz', 'scan', 'result'];

// ── stage manager ──
function setStage(name) {
  document.body.dataset.stage = name;
  STAGES.forEach((id) => { document.getElementById(id).hidden = id !== name; });
}
const flashEl = document.getElementById('flash');
const flash = (k) => gsap.fromTo(flashEl, { opacity: reduceMotion ? k * 0.25 : k }, { opacity: 0, duration: 0.7, ease: 'power2.out', overwrite: true });

// ── 3D engine (falls back to a CSS backdrop if WebGL is unavailable) ──
let engine = null;
try { engine = createEngine(document.getElementById('gl')); } catch (e) { engine = null; }
if (!engine) document.documentElement.classList.add('no-gl');

const funnel = createFunnel({ engine, audio, config: CONFIG, track, setStage, flash });
// intro watch-depth → Meta custom events (tells you which visitors really watched)
const seen = new Set();
const onProgress = (f) => {
  [25, 50, 75, 100].forEach((pct) => {
    if (f * 100 >= pct - 0.5 && !seen.has(pct)) { seen.add(pct); track('intro_progress', { percent: pct }); }
  });
};
const intro = createIntro({
  engine, audio, config: CONFIG, reduceMotion, onProgress,
  onSkip: (sec) => track('intro_skip', { second: Math.round(sec) }),
  onDone: () => funnel.start(),
});

wireLangSwitch(document);

// ── sound toggle (works across every stage) ──
const soundBtn = document.getElementById('sound');
function paintSound(on) {
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.querySelector('.s-label').textContent = on ? L.html.soundOn : L.html.soundOff;
  soundBtn.classList.toggle('is-on', on);
}
soundBtn.addEventListener('click', async () => {
  const v = intro.video;
  const usingVideo = document.getElementById('intro').classList.contains('is-video') && !document.getElementById('intro').hidden;
  if (audio.on || (usingVideo && !v.muted)) {
    audio.disable();
    if (v) v.muted = true;
    paintSound(false);
  } else {
    if (usingVideo) { v.muted = false; paintSound(true); return; }
    const ok = await audio.enable();
    paintSound(ok);
    if (ok) audio.hit('boom');
  }
});

// ── boot ──
async function boot() {
  setStage('intro');
  if (engine) {
    try { engine.warmup(); } catch (e) { /* render loop will still run */ }
    engine.start();
  }
  if (document.fonts && document.fonts.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
  }
  const bootEl = document.getElementById('boot');
  gsap.to(bootEl, { autoAlpha: 0, duration: 0.5, delay: 0.15, onComplete: () => bootEl.remove() });
  track('page_view');
  showConsentBanner();
  intro.play();
  // #brief deep-link (e.g. for retargeting ads) and returning visitors jump straight into the quiz
  let seen = false;
  try { seen = localStorage.getItem('arf_seen') === '1'; localStorage.setItem('arf_seen', '1'); } catch (e) { /* private mode */ }
  if (location.hash === '#brief' || (seen && !/[?&]intro\b/.test(location.search))) intro.skip();

  if (/[?&]debug\b/.test(location.search)) {
    window.__arf = { engine, intro, funnel, setStage, gsap };
    if (/[?&]pause\b/.test(location.search) && intro.timeline) intro.timeline.pause(0);
  }
}
boot();
