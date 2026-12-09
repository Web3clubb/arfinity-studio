// Showcase pages: play muted loops only while on screen, tap a Reel for sound, and the plan/room slider.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vids = document.querySelectorAll('video[data-play]');
  vids.forEach((v) => v.removeAttribute('controls'));
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    }), { threshold: 0.35 });
    vids.forEach((v) => io.observe(v));
  } else vids.forEach((v) => v.setAttribute('controls', ''));
  document.querySelectorAll('video[data-sound]').forEach((v) => v.addEventListener('click', () => {
    const on = v.muted;
    document.querySelectorAll('video[data-sound]').forEach((o) => { o.muted = true; o.parentElement.classList.remove('sound'); });
    v.muted = !on; if (on) { v.parentElement.classList.add('sound'); v.play().catch(() => {}); }
  }));
  const hero = document.querySelector('.sx-hero-v');
  if (hero && reduce) hero.pause();
  document.querySelectorAll('[data-ba]').forEach((ba) => {
    const r = ba.querySelector('input'), b = ba.querySelector('.sx-ba-b');
    const set = () => { const p = r.value / 100; b.style.clipPath = `inset(0 0 0 ${r.value}%)`; ba.style.setProperty('--p', p); };
    r.addEventListener('input', set); set();
  });
})();
