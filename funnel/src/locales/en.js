// English copy. Every visible word of the funnel lives in a locale file like this one.
// Keys must match tr.js and fa.js. *word* = orange highlight in the intro captions.
export default {
  code: 'en',
  dir: 'ltr',
  num: (s) => String(s),

  html: {
    title: 'Arfinity Studio — AI Video & Content Engine for Brands',
    description: 'Reels, TikToks and Shorts, long-form YouTube edits and Meta ads, run as one content engine. Take the 60-second brief and get your package on WhatsApp.',
    ogTitle: 'Arfinity Studio — AI Video & Content Engine for Brands',
    ogDesc: 'Short-form for every platform, long-form YouTube edits and Meta ads — one engine that never stops. Take the 60-second brief.',
    ogImageAlt: 'Arfinity Studio — You need an engine. Short-form, long-form YouTube and Meta ads.',
    ogLocale: 'en_US',
    soundOff: 'Tap for sound',
    soundOn: 'Sound on',
    introAria: 'Intro film',
    lockTag: ['The content engine', 'Short-form', 'Long-form', 'Meta Ads'],
    skip: 'Start my brief',
    quizAria: 'Your 60-second brief',
    progressAria: 'Brief progress',
    back: 'Back',
    keys: 'Press 1–5 to answer',
    cont: 'Continue',
    scanAria: 'Building your engine',
    scanKicker: 'Building your engine',
    resultAria: 'Your package',
    langAria: 'Language',
    noscriptDesc: 'Short-form for every platform, long-form YouTube edits and Meta ads management.',
    noscriptWa: 'Message us on WhatsApp: +90 546 877 99 78',
  },

  intro: {
    chapters: ['Hook', 'Engine', 'Formats', 'Go'],
    caps: [
      { kicker: 'The truth', line: "More posts won't fix it." },
      { line: 'You need an *engine.*' },
      { kicker: '01 — Short-form', line: 'Reels, TikToks & Shorts that *stop the scroll.*', chips: ['Instagram', 'TikTok', 'YouTube Shorts', 'Facebook', 'LinkedIn'] },
      { kicker: '02 — Long-form', line: 'YouTube edits people *actually finish.*', chips: ['Story & pacing', 'Retention cuts', 'Thumbnails', 'Titles'] },
      { kicker: '03 — Meta Ads', line: 'Ads built, launched & managed *to scale.*', chips: ['Creative', 'Targeting', 'Testing', 'Reporting'] },
      { line: 'One engine. Every platform. *Never stops.*' },
      { kicker: 'Next — your 60-second brief', line: "Let's build *yours.*" },
    ],
  },

  quiz: {
    business: {
      kicker: 'Your business', title: 'What are you building?', hint: 'Pick the closest match.',
      options: {
        local: ['Local business', 'Clinic, salon, restaurant, gym, real estate…'],
        ecom: ['E-commerce / product brand', 'You sell products online'],
        creator: ['Coach, creator or personal brand', 'You are the face of the business'],
        b2b: ['Agency, SaaS or B2B', 'Trust and authority close the deal'],
        other: ['Something else', 'We work across industries'],
      },
    },
    needs: {
      kicker: 'Your engine', title: 'What should we run for you?', hint: 'Choose everything that applies.',
      options: {
        short: ['Short-form videos', 'Reels · TikTok · YouTube Shorts · Facebook · LinkedIn'],
        long: ['Long-form YouTube edits', 'Retention-first edits, thumbnails & titles'],
        ads: ['Meta Ads management', 'Facebook + Instagram ads, from creative to scale'],
        unsure: ['Not sure — guide me', 'We will recommend the right mix'],
      },
    },
    goal: {
      kicker: 'Your goal', title: 'What is the #1 result you want?', hint: 'One answer — we will build around it.',
      options: {
        leads: ['More leads & enquiries', 'Fill the inbox and the calendar'],
        sales: ['More orders & sales', 'Turn attention into revenue'],
        audience: ['A bigger audience', 'Followers, views, reach'],
        authority: ['Authority & trust', 'Become the obvious choice in your market'],
      },
    },
    volume: {
      kicker: 'Your pace', title: 'How much content, every month?', hint: 'Rough is fine — we can adjust on WhatsApp.',
      options: {
        starter: ['4 – 8 pieces', 'Getting started'],
        steady: ['12 – 20 pieces', 'Posting consistently'],
        scale: ['30+ pieces', 'Dominating the feed'],
        unsure: ['Not sure yet', 'Advise me'],
      },
    },
    name: {
      kicker: 'Last step', title: 'Who are we talking to?',
      hint: 'Both optional — they go in your WhatsApp message so we can look you up and reply with real ideas.',
      placeholder: 'Your first name',
      placeholder2: 'Business name or @instagram',
      brandAria: 'Business name or Instagram',
      skip: 'Skip — show my package',
      build: 'Build my package',
    },
  },

  packages: {
    ignite: {
      tagline: 'Show up everywhere, every single week.',
      items: [
        '12 short-form edits / month — Reels, TikTok, Shorts',
        'Scroll-stopping hooks, captions & cover frames',
        'Platform-ready exports for every channel',
        'Monthly content calendar',
      ],
    },
    orbit: {
      tagline: 'Short-form reach plus long-form depth.',
      items: [
        '16 short-form edits / month',
        '2 long-form YouTube edits / month',
        'Thumbnail & title direction',
        'Long-form chopped into extra shorts',
        'Monthly content calendar',
      ],
    },
    infinity: {
      tagline: 'The full content engine — organic and paid.',
      items: [
        '24 short-form edits / month',
        '4 long-form YouTube edits / month',
        'Meta Ads management — setup, creative testing, weekly optimisation',
        'Ad creatives built from your best content',
        'Monthly performance report',
      ],
    },
  },

  ui: {
    q: (n) => `Q${n}`,
    platforms: {
      short: ['Instagram Reels', 'TikTok', 'YouTube Shorts', 'Facebook', 'LinkedIn'],
      long: ['YouTube'],
      ads: ['Meta Ads Manager'],
    },
    scanRead: 'Reading your brief',
    scanMap: 'Mapping platforms — ',
    scanMapDefault: 'Instagram · TikTok · YouTube · Facebook',
    scanSize: 'Sizing your monthly volume — ',
    scanSizeDefault: 'tailored',
    scanMatch: 'Matching your package',
    engineReady: 'Engine ready',
    matchIn: '— your match is in',
    packagesAria: 'Packages',
    best: 'Best match',
    waLong: 'Negotiate & order on WhatsApp',
    waShort: 'Order on WhatsApp',
    waMicro: 'Your brief is pre-filled — just hit send. No payment needed to chat.',
    waOpened: (p) => `WhatsApp opened with your ${p} brief — hit send and we'll take it from there.`,
    copy: 'Copy my brief',
    copied: 'Copied ✓',
    copyBlocked: 'Copy blocked — use the button',
    retake: 'Retake the brief',
    yourBrief: 'Your brief',
    briefKeys: { business: 'Business', needs: 'Needs', goal: 'Goal', volume: 'Volume' },
    inside: "What's inside",
    ourMatch: (n) => `Our match for you was ${n}.`,
  },

  // The WhatsApp message the visitor sends you, in their own language.
  msg: {
    hi: (brand, name, biz) => {
      const who = name ? ` I'm ${name}${biz ? ` from ${biz}` : ''}.` : biz ? ` This is ${biz}.` : '';
      return `Hi ${brand}! 👋${who}`;
    },
    interested: (p) => `I just finished your brief and I'm interested in the *${p}* package.`,
    business: 'Business',
    needs: 'Needs',
    goal: 'Main goal',
    volume: 'Monthly volume',
    closing: 'Can we talk pricing and get started?',
    ref: 'Ref',
  },
};
