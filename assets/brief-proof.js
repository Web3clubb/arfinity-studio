/* Arfinity Studio: proof strip + trust line for the /brief funnel.
   Plain script (no build step). It is linked from funnel/index.html and from the built
   brief/<lang>.html pages, so one file serves every language. Words for each language live below.
   Videos are muted, inline, looped, with a poster; nothing loads until the brief is on screen. */
(function () {
  'use strict';
  var V = '';
  // wide: a landscape clip shown full width above the row of vertical Reels.
  // Mia and the walkthrough are web versions from her video session (silent, posters made from her poster stills).
  var CLIPS = [
    { id: 'azure-walkthrough', w: 1280, h: 720, wide: true, tag: 'tag3d' },
    { id: 'mia-hotel-guest', w: 540, h: 960 },
    { id: 'reel-blue-door', w: 540, h: 960 },
    { id: 'reel-rooftop-night', w: 540, h: 960 },
  ];
  var T = {
    en: {
      kicker: 'Recent work',
      title: 'The Azure House',
      sub: 'A guesthouse in old Tbilisi that does not exist. A 3D walkthrough, Reels and guest moments, made with 3D and AI.',
      tag: 'AI concept',
      tag3d: '3D concept',
      clips: ['Walkthrough', 'Mia, the guest', 'Blue door arrival', 'Rooftop at night'],
      play: 'Play',
      close: 'Close',
      trust: 'Arfinity Studio makes AI video for hotels, real estate and hospitality brands.',
      email: 'Email',
      wa: 'WhatsApp',
    },
    tr: {
      kicker: 'Son çalışma',
      title: 'The Azure House',
      sub: 'Eski Tiflis’te aslında var olmayan bir misafirhane. 3D mekân turu, Reels ve misafir anları; 3D ve yapay zekâ ile.',
      tag: 'AI konsept',
      tag3d: '3D konsept',
      clips: ['Mekân turu', 'Misafir Mia', 'Mavi kapıda karşılama', 'Gece çatı katı'],
      play: 'Oynat',
      close: 'Kapat',
      trust: 'Arfinity Studio; oteller, gayrimenkul ve konaklama markaları için yapay zekâ ile video üretir.',
      email: 'E-posta',
      wa: 'WhatsApp',
    },
    fa: {
      kicker: 'نمونه‌کار',
      title: 'The Azure House',
      sub: 'یک مهمان‌خانه در تفلیس قدیم که وجود ندارد. گشت سه‌بعدی، ریلزها و لحظه‌های مهمان، ساخته‌شده با سه‌بعدی و هوش مصنوعی.',
      tag: 'کانسپت AI',
      tag3d: 'کانسپت سه‌بعدی',
      clips: ['گشت در خانه', 'میا، مهمان', 'ورود از درِ آبی', 'پشت‌بام در شب'],
      play: 'پخش',
      close: 'بستن',
      trust: 'آرفینیتی استودیو برای هتل‌ها، املاک و برندهای مهمان‌نوازی با هوش مصنوعی ویدیو می‌سازد.',
      email: 'ایمیل',
      wa: 'واتس‌اپ',
    },
  };
  var EMAIL = 'hello@arfinity.studio';
  var WA_NUM = '905468779978';
  var WA_SHOW = '+90 546 877 99 78';

  var lang = (document.documentElement.lang || 'en').slice(0, 2);
  var L = T[lang] || T.en;
  var quiz = document.getElementById('quiz');
  if (!quiz || document.getElementById('arfProof')) return;
  var wrap = quiz.querySelector('.q-wrap');
  var top = quiz.querySelector('.q-top');
  var foot = quiz.querySelector('.q-foot');
  if (!wrap || !top || !foot) return;

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  var saveData = !!conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
  var autoplay = !reduce && !saveData;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';

  // ── styles ──
  var css = [
    '.arf-proof{position:relative;z-index:2;margin:clamp(14px,2.4vh,22px) 0 0}',
    '.arf-proof__head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 10px}',
    '.arf-proof__k{font-family:var(--f-mono);font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--orange)}',
    '.arf-proof__t{font-family:var(--f-display);font-weight:700;font-stretch:85%;font-size:17px;letter-spacing:-.01em;color:var(--bone)}',
    '.arf-proof__s{margin:0 0 12px;font-size:13px;line-height:1.45;color:var(--dim);max-width:46ch}',
    '.arf-proof__row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:420px}',
    '.arf-clip{position:relative;display:block;width:100%;aspect-ratio:9/16;border-radius:10px;overflow:hidden;background:#141416;border:1px solid var(--line);cursor:pointer;padding:0;transition:border-color .3s,transform .3s}',
    '.arf-clip:hover{border-color:var(--line-2);transform:translateY(-2px)}',
    '.arf-clip--wide{grid-column:1/-1;aspect-ratio:16/9}',
    '.arf-clip:focus-visible{outline:2px solid var(--orange);outline-offset:2px}',
    '.arf-clip img,.arf-clip video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}',
    '.arf-clip video{opacity:0;transition:opacity .6s}',
    '.arf-clip.is-live video{opacity:1}',
    '.arf-clip__tag{white-space:nowrap;max-width:calc(100% - 14px);overflow:hidden;text-overflow:ellipsis;position:absolute;top:7px;inset-inline-start:7px;z-index:2;font-family:var(--f-mono);font-size:8.5px;letter-spacing:.12em;text-transform:uppercase;padding:4px 6px;border-radius:5px;background:rgba(9,9,10,.72);color:var(--bone);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}',
    '.arf-clip__cap{position:absolute;inset-inline:0;bottom:0;z-index:2;display:flex;align-items:center;gap:5px;padding:22px 8px 8px;font-size:11px;line-height:1.25;color:var(--bone);text-align:start;background:linear-gradient(180deg,rgba(9,9,10,0),rgba(9,9,10,.85))}',
    '.arf-clip__cap svg{flex:none;width:10px;height:10px;fill:var(--orange)}',
    '.arf-trust{position:relative;z-index:2;margin:clamp(10px,2vh,18px) 0 0;padding-top:14px;border-top:1px solid var(--line);font-size:13px;line-height:1.5;color:var(--dim)}',
    '.arf-trust p{margin:0 0 6px}',
    '.arf-trust b{color:var(--bone);font-weight:600}',
    '.arf-trust__c{display:flex;flex-wrap:wrap;gap:6px 18px}',
    '.arf-trust a{color:var(--bone);text-decoration:none;border-bottom:1px solid var(--line-2);padding-bottom:1px}',
    '.arf-trust a:hover{border-color:var(--orange)}',
    '.arf-trust span{color:var(--faint)}',
    /* wide screens: the reels sit in the open space on the right, over the 3D ribbon */
    '@media (min-width:1180px){',
    '.arf-proof{position:fixed;z-index:6;top:50%;inset-inline-end:clamp(24px,4vw,72px);transform:translateY(-50%);width:clamp(360px,30vw,480px);margin:0;padding:18px;border-radius:16px;background:rgba(9,9,10,.6);border:1px solid var(--line);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}',
    '.arf-proof__row{max-width:none}',
    '}',
    '@media (max-height:640px) and (min-width:1180px){.arf-proof__s{display:none}}',
    /* phones and tablets: a compact strip under the top bar */
    '@media (max-width:1179px){.arf-proof__s{display:none}.arf-proof__row{max-width:340px}}',
    '@media (max-width:820px){#quiz .q-body{padding-top:clamp(18px,3vh,32px)}.arf-proof{margin-top:12px}'+
      '.arf-proof__row{display:flex;gap:8px;max-width:none;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin-inline:calc(var(--pad) * -1);padding-inline:var(--pad)}'+
      '.arf-proof__row::-webkit-scrollbar{display:none}'+
      '.arf-clip{flex:none;height:min(24vh,176px);width:auto;scroll-snap-align:start}}',
    '[dir=rtl] .arf-clip__cap{text-align:right}',
    /* viewer */
    '.arf-view{position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:rgba(5,5,6,.9);padding:20px}',
    '.arf-view video{max-width:min(92vw,520px);max-height:86vh;border-radius:14px;background:#000}',
    '.arf-view video.is-wide{max-width:min(94vw,1100px)}',
    '.arf-view__x{position:absolute;top:calc(14px + env(safe-area-inset-top));inset-inline-end:14px;height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--line-2);color:var(--bone);font-family:var(--f-mono);font-size:11px;letter-spacing:.12em;text-transform:uppercase;background:rgba(9,9,10,.6)}',
    '.arf-view__tag{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);font-family:var(--f-mono);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim)}',
  ].join('');
  var st = document.createElement('style');
  st.id = 'arfProofCss';
  st.textContent = css;
  document.head.appendChild(st);

  // ── proof strip ──
  var proof = document.createElement('section');
  proof.id = 'arfProof';
  proof.className = 'arf-proof';
  proof.setAttribute('aria-label', L.kicker + ': ' + L.title);
  proof.innerHTML =
    '<div class="arf-proof__head"><span class="arf-proof__k">' + esc(L.kicker) + '</span>' +
    '<span class="arf-proof__t" lang="en" dir="ltr">' + esc(L.title) + '</span></div>' +
    '<p class="arf-proof__s">' + esc(L.sub) + '</p>' +
    '<div class="arf-proof__row">' + CLIPS.map(function (c, i) {
      var base = '/media/azure/' + c.id;
      var tag = L[c.tag || 'tag'];
      return '<button type="button" class="arf-clip' + (c.wide ? ' arf-clip--wide' : '') + '" data-src="' + base + '.mp4' + V + '" aria-label="' + esc(L.play + ': ' + L.clips[i] + ' (' + tag + ')') + '">' +
        '<img src="' + base + '.webp" alt="" width="' + c.w + '" height="' + c.h + '" loading="lazy" decoding="async">' +
        '<video muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true" tabindex="-1"></video>' +
        '<span class="arf-clip__tag">' + esc(tag) + '</span>' +
        '<span class="arf-clip__cap">' + PLAY + '<span>' + esc(L.clips[i]) + '</span></span></button>';
    }).join('') + '</div>';
  top.insertAdjacentElement('afterend', proof);

  // ── trust line ──
  var trust = document.createElement('div');
  trust.className = 'arf-trust';
  trust.id = 'arfTrust';
  trust.innerHTML =
    '<p>' + esc(L.trust).replace('Arfinity Studio', '<b lang="en" dir="ltr">Arfinity Studio</b>') + '</p>' +
    '<div class="arf-trust__c">' +
    '<span>' + esc(L.email) + ': <a href="mailto:' + EMAIL + '" dir="ltr" data-arf="email">' + EMAIL + '</a></span>' +
    '<span>' + esc(L.wa) + ': <a href="https://wa.me/' + WA_NUM + '" target="_blank" rel="noopener" dir="ltr" data-arf="wa">' + WA_SHOW + '</a></span>' +
    '</div>';
  foot.insertAdjacentElement('afterend', trust);

  // ── lazy video: load and play only while the brief is on screen ──
  var clips = [].slice.call(proof.querySelectorAll('.arf-clip'));
  function onScreen() { return !quiz.hidden && document.visibilityState === 'visible'; }
  function start(btn) {
    var v = btn.querySelector('video');
    if (!v.src) { v.src = btn.getAttribute('data-src'); }
    var p = v.play();
    if (p && p.then) p.then(function () { btn.classList.add('is-live'); }, function () { /* autoplay blocked: the poster stays */ });
  }
  function stop(btn) { var v = btn.querySelector('video'); if (v.src) v.pause(); }
  var visible = new Set();
  function sync() {
    clips.forEach(function (b) { if (autoplay && onScreen() && visible.has(b)) start(b); else stop(b); });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
      sync();
    }, { threshold: 0.25 });
    clips.forEach(function (b) { io.observe(b); });
  } else {
    clips.forEach(function (b) { visible.add(b); });
  }
  new MutationObserver(sync).observe(quiz, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', sync);

  // ── tap a clip: watch it bigger ──
  function track(name, extra) {
    try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: name }, extra || {})); } catch (e) { /* ignore */ }
  }
  var lastFocus = null;
  function openView(btn, i) {
    lastFocus = btn;
    var box = document.createElement('div');
    box.className = 'arf-view';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', L.clips[i]);
    box.innerHTML = '<video' + (btn.classList.contains('arf-clip--wide') ? ' class="is-wide"' : '') + ' controls playsinline autoplay muted loop src="' + btn.getAttribute('data-src') + '" poster="' + btn.querySelector('img').getAttribute('src') + '"></video>' +
      '<button type="button" class="arf-view__x">' + esc(L.close) + '</button>' +
      '<span class="arf-view__tag">' + esc(btn.querySelector('.arf-clip__tag').textContent) + ' · The Azure House</span>';
    document.body.appendChild(box);
    clips.forEach(stop);
    var x = box.querySelector('.arf-view__x');
    function close() {
      window.removeEventListener('keydown', key, true);
      box.remove();
      sync();
      if (lastFocus) lastFocus.focus();
    }
    // while the viewer is open, keys belong to it, not to the quiz behind it
    function key(e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') e.stopPropagation();
    }
    x.addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    window.addEventListener('keydown', key, true);
    x.focus();
    track('arf_proof_open', { clip: CLIPS[i].id });
  }
  clips.forEach(function (b, i) {
    b.addEventListener('click', function () { openView(b, i); });
    // keep the quiz's key shortcuts (1-9, Enter, Backspace, arrows) from firing while a clip has focus
    b.addEventListener('keydown', function (e) { if (e.key !== 'Tab') e.stopPropagation(); });
  });
  trust.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-arf]');
    if (a) track('arf_trust_contact', { channel: a.getAttribute('data-arf') });
  });
})();
