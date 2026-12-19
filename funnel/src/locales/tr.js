// Türkçe metinler. Anahtarlar en.js ile aynı olmalı. *kelime* = giriş filmindeki turuncu vurgu.
export default {
  code: 'tr',
  dir: 'ltr',
  num: (s) => String(s),

  html: {
    title: 'Arfinity Studio — Markalar İçin Video ve İçerik Motoru',
    description: 'Reels ve TikTok videoları, uzun YouTube kurguları ve Meta reklamları tek bir içerik motorunda. 60 saniyelik brifi doldurun, paketiniz WhatsApp’tan gelsin.',
    ogTitle: 'Arfinity Studio — Markalar İçin Video ve İçerik Motoru',
    ogDesc: 'Her platform için kısa videolar, uzun YouTube kurguları ve Meta reklamları — hiç durmayan tek bir motor. 60 saniyelik brifi doldurun.',
    ogImageAlt: 'Arfinity Studio — Kısa videolar, uzun YouTube kurguları ve Meta reklamları.',
    ogLocale: 'tr_TR',
    soundOff: 'Ses için dokunun',
    soundOn: 'Ses açık',
    introAria: 'Tanıtım filmi',
    lockTag: ['İçerik motoru', 'Kısa video', 'Uzun video', 'Meta Reklamları'],
    skip: 'Brifime başla',
    quizAria: '60 saniyelik brifiniz',
    progressAria: 'Brif ilerlemesi',
    back: 'Geri',
    keys: 'Yanıtlamak için 1–5 tuşlarına basın',
    cont: 'Devam',
    scanAria: 'Motorunuz kuruluyor',
    scanKicker: 'Motorunuz kuruluyor',
    resultAria: 'Paketiniz',
    langAria: 'Dil',
    noscriptDesc: 'Her platform için kısa videolar, uzun YouTube kurguları ve Meta reklam yönetimi.',
    noscriptWa: 'WhatsApp’tan yazın: +90 546 877 99 78',
  },

  intro: {
    chapters: ['Kanca', 'Motor', 'Formatlar', 'Başla'],
    caps: [
      { kicker: 'İşin aslı', line: 'Daha çok paylaşım *yetmez.*' },
      { line: 'Size bir *motor* lazım.' },
      { kicker: '01 — Kısa video', line: 'Akışı *durduran* Reels, TikTok ve Shorts.', chips: ['Instagram', 'TikTok', 'YouTube Shorts', 'Facebook', 'LinkedIn'] },
      { kicker: '02 — Uzun video', line: 'Sonuna kadar *izlenen* YouTube kurguları.', chips: ['Hikâye ve ritim', 'İzlenme odaklı kurgu', 'Kapak görselleri', 'Başlıklar'] },
      { kicker: '03 — Meta Reklamları', line: 'Reklamlar kurulur, yayınlanır ve *büyütülür.*', chips: ['Kreatif', 'Hedefleme', 'Test', 'Raporlama'] },
      { line: 'Tek motor. Her platform. *Hiç durmaz.*' },
      { kicker: 'Sırada — 60 saniyelik brifiniz', line: 'Şimdi *sizinkini* kuralım.' },
    ],
  },

  quiz: {
    business: {
      kicker: 'İşletmeniz', title: 'Nasıl bir işiniz var?', hint: 'Size en yakın seçeneği seçin.',
      options: {
        local: ['Yerel işletme', 'Klinik, güzellik salonu, restoran, spor salonu, emlak…'],
        ecom: ['E-ticaret / ürün markası', 'Ürünlerinizi internetten satıyorsunuz'],
        creator: ['Koç, içerik üreticisi veya kişisel marka', 'İşinizin yüzü sizsiniz'],
        b2b: ['Ajans, SaaS veya B2B', 'Satışı güven ve uzmanlık kapatır'],
        other: ['Başka bir alan', 'Her sektörle çalışıyoruz'],
      },
    },
    needs: {
      kicker: 'Motorunuz', title: 'Sizin için neyi yönetelim?', hint: 'Uyan seçeneklerin hepsini işaretleyin.',
      options: {
        short: ['Kısa videolar', 'Reels · TikTok · YouTube Shorts · Facebook · LinkedIn'],
        long: ['Uzun YouTube kurguları', 'İzlenme odaklı kurgu, kapak görseli ve başlık'],
        ads: ['Meta reklam yönetimi', 'Facebook + Instagram reklamları, kreatiften büyümeye'],
        unsure: ['Emin değilim — yol gösterin', 'Size en doğru karışımı biz önerelim'],
      },
    },
    goal: {
      kicker: 'Hedefiniz', title: 'En çok istediğiniz sonuç ne?', hint: 'Tek cevap — her şeyi onun etrafında kuracağız.',
      options: {
        leads: ['Daha fazla talep ve müşteri adayı', 'Mesaj kutunuz ve takviminiz dolsun'],
        sales: ['Daha fazla sipariş ve satış', 'İlgiyi gelire dönüştürün'],
        audience: ['Daha büyük bir kitle', 'Takipçi, izlenme, erişim'],
        authority: ['Otorite ve güven', 'Sektörünüzde ilk akla gelen siz olun'],
      },
    },
    volume: {
      kicker: 'Temponuz', title: 'Her ay ne kadar içerik?', hint: 'Yaklaşık olması yeterli — WhatsApp’ta netleştiririz.',
      options: {
        starter: ['4 – 8 içerik', 'Yeni başlıyorum'],
        steady: ['12 – 20 içerik', 'Düzenli paylaşım'],
        scale: ['30+ içerik', 'Akışın her yerinde olmak'],
        unsure: ['Henüz emin değilim', 'Bana önerin'],
      },
    },
    name: {
      kicker: 'Son adım', title: 'Kiminle konuşuyoruz?',
      hint: 'İkisi de isteğe bağlı — yanıt vermeden önce Instagram hesabınıza bakarız; fikirlerimiz markanıza uyar.',
      placeholder: 'Instagram kullanıcı adınız',
      placeholder2: 'İşletme adı',
      brandAria: 'İşletme adı',
      skip: 'Atla — paketimi göster',
      build: 'Paketimi oluştur',
    },
  },

  packages: {
    ignite: {
      tagline: 'Her hafta, her platformda görünür olun.',
      items: [
        'Ayda 12 kısa video kurgusu — Reels, TikTok, Shorts',
        'Akışı durduran kancalar, altyazılar ve kapak kareleri',
        'Her kanal için platforma hazır çıktılar',
        'Aylık içerik takvimi',
      ],
    },
    orbit: {
      tagline: 'Kısa videoyla erişim, uzun videoyla derinlik.',
      items: [
        'Ayda 16 kısa video kurgusu',
        'Ayda 2 uzun YouTube kurgusu',
        'Kapak görseli ve başlık yönlendirmesi',
        'Uzun videolardan ek kısa videolar',
        'Aylık içerik takvimi',
      ],
    },
    infinity: {
      tagline: 'Eksiksiz içerik motoru — organik ve reklam.',
      items: [
        'Ayda 24 kısa video kurgusu',
        'Ayda 4 uzun YouTube kurgusu',
        'Meta reklam yönetimi — kurulum, kreatif testleri, haftalık optimizasyon',
        'En iyi içeriklerinizden reklam kreatifleri',
        'Aylık performans raporu',
      ],
    },
  },

  ui: {
    q: (n) => `S${n}`,
    platforms: {
      short: ['Instagram Reels', 'TikTok', 'YouTube Shorts', 'Facebook', 'LinkedIn'],
      long: ['YouTube'],
      ads: ['Meta Reklam Yöneticisi'],
    },
    scanRead: 'Brifiniz okunuyor',
    scanMap: 'Platformlar belirleniyor — ',
    scanMapDefault: 'Instagram · TikTok · YouTube · Facebook',
    scanSize: 'Aylık hacminiz hesaplanıyor — ',
    scanSizeDefault: 'size özel',
    scanMatch: 'Paketiniz eşleştiriliyor',
    engineReady: 'Motor hazır',
    matchIn: '— size en uygun paket belli oldu',
    packagesAria: 'Paketler',
    best: 'En uygun',
    waLong: 'WhatsApp’ta görüşün ve sipariş verin',
    waShort: 'WhatsApp’tan sipariş ver',
    waMicro: 'Brifiniz mesaja hazır yazıldı — sadece gönderin. Konuşmak için ödeme gerekmez.',
    waOpened: (p) => `WhatsApp, ${p} brifinizle açıldı — gönderin, gerisini biz hallederiz.`,
    copy: 'Brifimi kopyala',
    copied: 'Kopyalandı ✓',
    copyBlocked: 'Kopyalanamadı — butonu kullanın',
    retake: 'Brifi yeniden doldur',
    yourBrief: 'Brifiniz',
    briefKeys: { business: 'İşletme', needs: 'İhtiyaç', goal: 'Hedef', volume: 'Hacim' },
    inside: 'Pakette neler var',
    ourMatch: (n) => `Sizin için önerimiz ${n} paketiydi.`,
  },

  msg: {
    hi: (brand, ig, biz) => {
      const who = ig ? ` Instagram'da ${ig}${biz ? ` (${biz})` : ''} olarak yazıyorum.` : biz ? ` ${biz} adına yazıyorum.` : '';
      return `Merhaba ${brand}! 👋${who}`;
    },
    interested: (p) => `Brifinizi doldurdum, *${p}* paketiyle ilgileniyorum.`,
    business: 'İşletme',
    needs: 'İhtiyaçlar',
    goal: 'Ana hedef',
    volume: 'Aylık hacim',
    closing: 'Fiyatları konuşup başlayabilir miyiz?',
    ref: 'Ref',
  },
};
