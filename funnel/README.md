# Arfinity Studio — 3D Motion Funnel

**Flow:** autoplaying 3D intro film (~19s) → 5-step brief → "building your engine" scan → matched package → **WhatsApp with the brief pre-filled**.

## Run it

```bash
npm install        # three, gsap, vite (+ self-hosted fonts)
npm run dev        # local preview with hot reload
npm run build      # → dist/index.html  (ONE self-contained file)
```

Upload `dist/index.html` to any host (Netlify drop, Vercel, cPanel, GitHub Pages). No server needed.

## Make it yours — edit `src/config.js`

| Setting | What it does |
|---|---|
| `whatsappNumber` | **Set this first.** Country code + number, digits only (e.g. `971501234567`). Until set, WhatsApp opens with the brief and lets the visitor pick a contact. You can also test with `?wa=971501234567` in the URL. |
| `introVideo` | Optional MP4 to use instead of the built-in 3D film (autoplays muted, quiz starts when it ends). |
| `leadWebhook` | Optional Make / Zapier / n8n webhook: every finished brief and WhatsApp click is POSTed as form fields. |
| `metaPixelId` | Optional Meta Pixel: fires `ViewContent` (quiz start), `Lead` (brief done), `Contact` (WhatsApp click). |
| `quiz` | Questions and answers. |
| `packages` | Package names, taglines and deliverables (**the current counts are placeholders**). |
| `recommend()` | Rules that pick the best-match package. |

Also update the WhatsApp link inside `<noscript>` in `index.html`.

## Handy links

- `yoursite.com/#brief` skips the intro and jumps straight into the quiz (useful for retargeting ads).
- Pushes `arf_*` events to `window.dataLayer`, so Google Tag Manager can see them.

## How it is built

- `src/engine.js` + `src/shaders.js`: Three.js scene. An infinity ribbon of live "content frames" (9:16 shorts, 16:9 YouTube, 4:5 Meta ads) drawn entirely in shaders, with bloom, chromatic aberration and grain. It turns into a vertical figure-8 on phones, lowers its own quality on slow devices, and falls back to a CSS backdrop if WebGL is missing.
- `src/intro.js`: the film timeline (GSAP): hook → ignition → title lockup → three service chapters → finale.
- `src/funnel.js`: quiz, scan, result, WhatsApp message builder, copy-brief fallback, webhook.
- `src/audio.js`: generative score and UI sounds (Web Audio). Sound starts only after a tap, because browsers block sound on autoplay.

## Meta ads tracking (Pixel + Conversions API)

| Funnel moment | Meta event | Use it for |
|---|---|---|
| Page opens | `PageView` | reach / landing-page views |
| Watched 25 / 50 / 75 / 100 % of the intro | `IntroWatched {percent}` (custom) | retarget people who watched |
| Skipped the intro | `IntroSkipped {second}` (custom) | creative insight |
| Started the brief | `ViewContent` | top-of-funnel optimisation |
| Each quiz answer | `QuizStep {step, question}` (custom) | drop-off per question |
| Finished the brief | **`Lead`** `{content_name: package, business, goal, volume}` | **optimise campaigns on this first** |
| Tapped WhatsApp | **`Contact`** `{content_name: package}` | your real conversion; switch optimisation to it once it gets ~50 a week |

Every event is sent twice with the same `eventID`: once from the browser (Pixel) and once from the server (`api/capi.js`, Conversions API). Meta counts it once, and still records the events that iOS or ad blockers stop. The server copy includes hashed first name, an anonymous visitor ID, IP/user-agent, `_fbp` and `_fbc`, which raises Event Match Quality.

**UTMs.** Put these in each ad's URL parameters:
`utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}`
They are attached to every event, sent to the lead webhook, and added to the end of the WhatsApp message (`Ref: campaign / ad`), so you can see which ad brought each chat.

**Setup checklist**
1. `src/config.js` → `metaPixelId: 'YOUR_ID'`, then `npm run build`.
2. Deploy on Vercel (`vercel.json` is included; `api/capi.js` becomes `/api/capi`).
3. Vercel env vars: `META_PIXEL_ID`, `META_CAPI_TOKEN` (Events Manager → dataset → Settings → Conversions API → Generate access token), optionally `META_TEST_EVENT_CODE` while testing.
4. Events Manager → Test events: open the site and check that each event shows as **Browser + Server, deduplicated**.
5. Business settings → Brand safety → Domains: verify your domain (DNS TXT record in Vercel).
