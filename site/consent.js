// Content pages (/hotels, /guides, /work/...): cookie consent + Meta Pixel.
// The Pixel only loads after Accept; the choice is shared with the /brief funnel (localStorage 'arf_consent').
(() => {
  const PIXEL = '1802309854201505';
  const KEY = 'arf_consent';
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const set = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } };

  function pixel() {
    if (window.fbq) return;
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    let vid = null; try { vid = localStorage.getItem('arf_vid'); } catch (e) { /* noop */ }
    window.fbq('init', PIXEL, vid ? { external_id: vid } : {});
    window.fbq('track', 'PageView');
    const page = document.body.dataset.page;
    if (page) window.fbq('track', 'ViewContent', { content_name: page, content_category: 'site-page' });
    // clicks towards the brief, for audiences ("read the showcase and clicked through")
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="/brief"]');
      if (a) window.fbq('trackCustom', 'BriefClick', { from: page || location.pathname });
    });
  }

  function banner() {
    const el = document.createElement('div');
    el.className = 'consent';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Cookie choice');
    el.innerHTML = '<p>We use cookies (Meta Pixel) to measure our ads and show them again to people who visited. Your choice. <a href="/privacy">Privacy</a></p><div class="consent-btns"><button type="button" class="consent-no">Decline</button><button type="button" class="consent-yes">Accept</button></div>';
    el.querySelector('.consent-yes').addEventListener('click', () => { set('granted'); el.remove(); pixel(); });
    el.querySelector('.consent-no').addEventListener('click', () => { set('denied'); el.remove(); });
    document.body.appendChild(el);
  }

  const v = get();
  if (v === 'granted') pixel();
  else if (v !== 'denied') banner();
  // "Change cookie choice" button on /privacy
  document.querySelectorAll('[data-consent-reset]').forEach((b) => b.addEventListener('click', () => {
    try { localStorage.removeItem(KEY); } catch (e) { /* noop */ }
    if (!document.querySelector('.consent')) banner();
  }));
})();
