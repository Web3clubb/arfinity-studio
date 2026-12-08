// The autoplaying intro "film": ~19s of real-time 3D + kinetic type, then hands off to the quiz.
import gsap from 'gsap';

const DUR = 18.9;
const CHAPTERS = [
  { label: 'Hook', from: 0, to: 4.0 },
  { label: 'Engine', from: 4.0, to: 7.2 },
  { label: 'Formats', from: 7.2, to: 15.1 },
  { label: 'Go', from: 15.1, to: DUR },
];

const CAPS = [
  { pos: 'center', at: 0.35, dur: 1.95, kicker: 'The truth', line: "More posts won't fix it." },
  { pos: 'center', at: 2.35, dur: 1.6, line: 'You need an *engine.*' },
  { pos: 'left', at: 7.3, dur: 2.5, kicker: '01 — Short-form', line: 'Reels, TikToks & Shorts that *stop the scroll.*', chips: ['Instagram', 'TikTok', 'YouTube Shorts', 'Facebook', 'LinkedIn'] },
  { pos: 'left', at: 9.9, dur: 2.5, kicker: '02 — Long-form', line: 'YouTube edits people *actually finish.*', chips: ['Story & pacing', 'Retention cuts', 'Thumbnails', 'Titles'] },
  { pos: 'left', at: 12.5, dur: 2.5, kicker: '03 — Meta Ads', line: 'Ads built, launched & managed *to scale.*', chips: ['Creative', 'Targeting', 'Testing', 'Reporting'] },
  { pos: 'center', at: 15.2, dur: 1.95, line: 'One engine. Every platform. *Never stops.*' },
  { pos: 'center', at: 17.3, dur: 99, kicker: 'Next — your 60-second brief', line: "Let's build *yours.*", final: true },
];

function words(str) {
  let em = false;
  return str
    .split(' ')
    .map((tok) => {
      let t = tok;
      let close = false;
      if (t.startsWith('*')) { em = true; t = t.slice(1); }
      if (t.endsWith('*')) { close = true; t = t.slice(0, -1); }
      const html = `<span class="w"><span class="wi${em ? ' em' : ''}">${t}</span></span>`;
      if (close) em = false;
      return html;
    })
    .join(' ');
}

const fmtTC = (s) => {
  const f = Math.floor((s % 1) * 24);
  const sec = Math.floor(s) % 60;
  const min = Math.floor(s / 60);
  const z = (n) => String(n).padStart(2, '0');
  return `00:${z(min)}:${z(sec)}:${z(f)}`;
};

export function createIntro({ engine, audio, config, onDone, reduceMotion, onProgress, onSkip }) {
  const root = document.getElementById('intro');
  const capsEl = root.querySelector('#captions');
  const lockup = root.querySelector('#lockup');
  const bars = root.querySelectorAll('.bars');
  const huds = root.querySelectorAll('.hud, .hud-bot');
  const tcEl = root.querySelector('#tc');
  const chaptersEl = root.querySelector('#chapters');
  const skipBtn = root.querySelector('#skip');
  const video = root.querySelector('#introVideo');
  const flashEl = document.getElementById('flash');
  const P = engine ? engine.p : null;

  chaptersEl.innerHTML = CHAPTERS.map((c) => `<div class="ch" style="flex:${(c.to - c.from).toFixed(2)}"><span>${c.label}</span><i><b></b></i></div>`).join('');
  const fills = [...chaptersEl.querySelectorAll('b')];

  let tl = null;
  let done = false;

  const flash = (k) => {
    gsap.fromTo(flashEl, { opacity: reduceMotion ? k * 0.25 : k }, { opacity: 0, duration: 0.7, ease: 'power2.out', overwrite: true });
  };
  const pulse = (k) => engine && engine.pulse(reduceMotion ? k * 0.4 : k);

  function progress(t, total) {
    tcEl.textContent = fmtTC(t);
    if (onProgress && total) onProgress(t / total);
    if (total === DUR) {
      CHAPTERS.forEach((c, i) => {
        const v = Math.min(1, Math.max(0, (t - c.from) / (c.to - c.from)));
        fills[i].style.transform = `scaleX(${v})`;
      });
    } else {
      const v = total ? t / total : 0;
      CHAPTERS.forEach((c, i) => {
        const a = c.from / DUR, b = c.to / DUR;
        fills[i].style.transform = `scaleX(${Math.min(1, Math.max(0, (v - a) / (b - a)))})`;
      });
    }
  }

  function buildCap(c) {
    const el = document.createElement('div');
    el.className = `cap cap--${c.pos}${c.final ? ' cap--final' : ''}`;
    el.innerHTML =
      (c.kicker ? `<div class="cap-kicker"><i></i>${c.kicker}</div>` : '') +
      `<h2 class="cap-line">${words(c.line)}</h2>` +
      (c.chips ? `<div class="cap-chips">${c.chips.map((x) => `<span>${x}</span>`).join('')}</div>` : '') +
      (c.final ? '<div class="cap-load"><i></i></div>' : '');
    capsEl.appendChild(el);
    const t = gsap.timeline();
    const kick = el.querySelector('.cap-kicker');
    const chips = el.querySelectorAll('.cap-chips span');
    t.set(el, { autoAlpha: 1, y: 0 }, 0);
    if (kick) t.fromTo(kick, { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'power3.out' }, 0);
    t.fromTo(el.querySelectorAll('.wi'), { yPercent: 118, rotate: 5 }, { yPercent: 0, rotate: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05 }, 0.05);
    if (chips.length) t.fromTo(chips, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.06, ease: 'power2.out' }, 0.45);
    if (c.final) t.fromTo(el.querySelector('.cap-load i'), { scaleX: 0 }, { scaleX: 1, duration: DUR - c.at, ease: 'none' }, 0);
    else t.to(el, { autoAlpha: 0, y: -14, duration: 0.32, ease: 'power2.in' }, c.dur - 0.32);
    return t;
  }

  function playFilm() {
    tl = gsap.timeline({
      onUpdate: () => progress(tl.time(), DUR),
      onComplete: () => finish(false),
    });

    // frame + HUD
    tl.fromTo(bars, { scaleY: 0 }, { scaleY: 1, duration: 1.1, ease: 'power3.inOut' }, 0)
      .fromTo(huds, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 0.3);

    CAPS.forEach((c) => tl.add(buildCap(c), c.at));

    // lockup
    const rows = lockup.querySelectorAll('.lk-in');
    tl.set(lockup, { autoAlpha: 1, scale: 1 }, 4.1)
      .fromTo(rows, { yPercent: 112 }, { yPercent: 0, duration: 1.0, ease: 'expo.out', stagger: 0.12 }, 4.1)
      .fromTo(lockup.querySelector('.lk-tag'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 4.7)
      .to(lockup, { autoAlpha: 0, scale: 0.97, duration: 0.45, ease: 'power2.in' }, 6.7);

    if (P) {
      tl.set(P, {
        draw: 0, density: 0, speed: 0, twist: 0.25, camX: 0, camY: 0, camZ: 30, lookX: 0, lookY: 0, lookZ: 0,
        offX: 0, offY: 0, rotY: 0, rotX: 0, focusV: 1, focusW: 1, focusA: 1, bloom: 0.9, aberr: 0.15,
        glow: 0, dust: 0, head: 0, warp: 0, vig: 1,
      }, 0)
        .to(P, { dust: 0.5, duration: 2.5, ease: 'power1.out' }, 0)
        .to(P, { camZ: 23, duration: 3.9, ease: 'power1.inOut' }, 0)
        .to(P, { head: 1, duration: 0.6, ease: 'back.out(3)' }, 2.5)
        // ignition
        .to(P, { draw: 1, duration: 2.1, ease: 'power2.inOut' }, 3.9)
        .to(P, { density: 1, duration: 2.6, ease: 'power1.in' }, 4.0)
        .to(P, { speed: 0.03, duration: 2.5, ease: 'power1.in' }, 4.0)
        .to(P, { camZ: 19, twist: 0.45, duration: 3.2, ease: 'power2.inOut' }, 3.9)
        .to(P, { head: 0, duration: 0.4 }, 6.0)
        .fromTo(P, { camX: -2.2, rotY: 0.16 }, { camX: 2.2, rotY: -0.16, duration: 3.3, ease: 'sine.inOut', immediateRender: false }, 3.95);

      const fmt = (at, f, cam) => {
        tl.to(P, { focusV: f[0], focusW: f[1], focusA: f[2], duration: 0.6, ease: 'power2.out' }, at)
          .to(P, { ...cam, duration: 2.3, ease: 'power3.inOut' }, at - 0.15)
          .call(() => { audio.hit('whoosh'); pulse(0.45); }, null, at);
      };
      fmt(7.2, [1, 0.1, 0.1], { camX: -7.2, camY: 0.4, camZ: 10.5, lookX: -8.4, lookY: 0.2, rotY: 0.18, twist: 0.15, speed: 0.02 });
      fmt(9.8, [0.1, 1, 0.1], { camX: 3.8, camY: -0.4, camZ: 11.5, lookX: 1.6, lookY: 0.3, rotY: -0.2, twist: 0.15 });
      fmt(12.4, [0.1, 0.1, 1], { camX: 0, camY: 3, camZ: 12.5, lookX: -1.8, lookY: 1.2, rotY: 0, twist: 0.3 });

      // finale
      tl.to(P, { focusV: 0.7, focusW: 0.7, focusA: 0.7, duration: 0.5 }, 15.0)
        .to(P, { camX: 0, camY: 0, lookX: 0, lookY: 0, camZ: 22, twist: 1, speed: 0.13, warp: 1, aberr: 1.1, bloom: 1.25, rotY: 0.45, rotX: -0.12, duration: 1.9, ease: 'power3.inOut' }, 15.0)
        .to(P, { speed: 0.04, warp: 0, aberr: 0.15, bloom: 0.9, twist: 0.4, camZ: 21, rotY: 0, rotX: 0, focusV: 0.45, focusW: 0.45, focusA: 0.45, duration: 1.5, ease: 'power3.out' }, 17.15);
    }

    // sound + flashes
    tl.call(() => audio.hit('riser'), null, 1.8)
      .call(() => { audio.hit('boom'); pulse(1.2); flash(0.55); }, null, 3.9)
      .call(() => audio.hit('riser'), null, 15.0)
      .call(() => { audio.hit('boom'); pulse(1.6); flash(0.65); }, null, 17.15);
  }

  function playVideo() {
    root.classList.add('is-video');
    video.src = config.introVideo;
    video.muted = true;
    video.playsInline = true;
    gsap.fromTo(huds, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 });
    gsap.fromTo(bars, { scaleY: 0 }, { scaleY: 1, duration: 1 });
    video.addEventListener('timeupdate', () => progress(video.currentTime, video.duration || 0));
    video.addEventListener('ended', () => finish(false), { once: true });
    video.addEventListener('error', () => { root.classList.remove('is-video'); playFilm(); }, { once: true });
    const pr = video.play();
    if (pr && pr.catch) pr.catch(() => { root.classList.remove('is-video'); playFilm(); });
  }

  function finish(skipped) {
    if (done) return;
    done = true;
    if (tl) tl.pause();
    if (!video.paused) video.pause();
    if (skipped) {
      audio.hit('whoosh'); pulse(1); flash(0.45);
      if (onSkip) onSkip(tl ? tl.time() : video.currentTime || 0);
    }
    gsap.timeline({ onComplete: () => { root.hidden = true; onDone(); } })
      .to(bars, { scaleY: 0, duration: 0.6, ease: 'power3.inOut' }, 0)
      .to([...huds, capsEl, lockup, video], { autoAlpha: 0, duration: 0.4 }, 0);
  }

  skipBtn.addEventListener('click', () => finish(true));

  return {
    play() {
      if (config.introVideo) playVideo();
      else playFilm();
    },
    get video() { return video; },
    get timeline() { return tl; },
    skip: () => finish(true),
  };
}
