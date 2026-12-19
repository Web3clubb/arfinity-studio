// Telegram lead alerts (free). Setup:
//   1. Telegram → @BotFather → /newbot → copy the token.
//   2. Vercel → Settings → Environment Variables → TELEGRAM_BOT_TOKEN = that token (Production) → redeploy.
//   3. Send your bot the pairing code (env TELEGRAM_PAIR_CODE), then open /api/telegram-setup.
// The chat that sent the code is saved in Supabase funnel_settings, so only you get the alerts.
// TELEGRAM_CHAT_ID (optional) skips pairing.
import { LABELS, replyHints } from './funnel.mjs';

const KEY = 'telegram_chat_id';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function telegramToken() {
  const t = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  return /^\d{5,}:[A-Za-z0-9_-]{20,}$/.test(t) ? t : null;
}

async function tg(token, method, body) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
    signal: AbortSignal.timeout(8000),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    const err = new Error(`telegram_${method}_${res.status}`);
    err.status = res.status;
    throw err;
  }
  return json.result;
}

async function readSetting(db, key) {
  const res = await fetch(`${db.url}/rest/v1/funnel_settings?select=value&key=eq.${encodeURIComponent(key)}`, {
    headers: { apikey: db.key, Authorization: `Bearer ${db.key}` },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) return null;
  const rows = await res.json().catch(() => []);
  return rows?.[0]?.value || null;
}

async function writeSetting(db, key, value) {
  await fetch(`${db.url}/rest/v1/funnel_settings?on_conflict=key`, {
    method: 'POST',
    headers: {
      apikey: db.key,
      Authorization: `Bearer ${db.key}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({ key, value: String(value), updated_at: new Date().toISOString() }),
    signal: AbortSignal.timeout(6000),
  });
}

/** Finds the private chat that sent the pairing code. Returns { chatId, fresh } or null. */
export async function resolveChat(db, token = telegramToken()) {
  if (!token) return null;
  const envId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (/^-?\d{3,20}$/.test(envId)) return { chatId: envId, fresh: false };
  if (db) {
    try {
      const saved = await readSetting(db, KEY);
      if (saved) return { chatId: saved, fresh: false };
    } catch { /* fall through */ }
  }
  // compare letters/digits only, so "arf–ngj4sn", "`ARF-NGJ4SN`" or "ARF NGJ4SN" all match
  const norm = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const code = norm(process.env.TELEGRAM_PAIR_CODE);
  if (code.length < 6) return null;
  const updates = await tg(token, 'getUpdates', { limit: 100 });
  const privateMsgs = (updates || []).map((u) => u.message || u.edited_message).filter((m) => m && m.chat?.type === 'private');
  resolveChat.lastSeen = privateMsgs.length;
  const hit = [...privateMsgs].reverse().find((m) => norm(m.text).includes(code));
  if (!hit) return null;
  const chatId = String(hit.chat.id);
  if (db) {
    try { await writeSetting(db, KEY, chatId); } catch { /* still usable this time */ }
  }
  return { chatId, fresh: true };
}

export async function botUsername(token = telegramToken()) {
  if (!token) return null;
  try { return (await tg(token, 'getMe')).username || null; } catch { return null; }
}

export function renderTelegram(ev, { id } = {}) {
  const a = ev.answers;
  const pkg = LABELS.package[ev.pkg] || '—';
  let brand = a.brand ? esc(a.brand) : '';
  if (a.brand && /^@[A-Za-z0-9._]{1,30}$/.test(a.brand)) {
    brand = `<a href="https://www.instagram.com/${esc(a.brand.slice(1))}">${esc(a.brand)}</a>`;
  }
  const ig = a.instagram ? `<a href="https://www.instagram.com/${esc(a.instagram)}/">@${esc(a.instagram)}</a>` : '';
  const who = [ig || (a.name ? `<b>${esc(a.name)}</b>` : '<b>New visitor</b>'), ig && a.name ? esc(a.name) : '', brand].filter(Boolean).join(' · ');
  const ad = [ev.utm.utm_campaign, ev.utm.utm_content].filter(Boolean).join(' / ');
  const source = [ev.utm.utm_source, ev.utm.utm_medium].filter(Boolean).join(' / ') || (ev.utm.fbclid ? 'facebook' : 'direct / organic');
  const hints = replyHints(ev);
  return [
    `🟢 <b>New WhatsApp lead — ${esc(pkg)}</b>`,
    '',
    `👤 ${who}`,
    `🗣 ${esc(LABELS.lang[ev.lang] || '🇬🇧 English')}`,
    `🏷 ${esc(LABELS.business[a.business] || '—')}`,
    `🎬 ${esc(a.needs.map((n) => LABELS.needs[n]).join(', ') || '—')}`,
    `🎯 ${esc(LABELS.goal[a.goal] || '—')}`,
    `📦 ${esc(LABELS.volume[a.volume] || '—')}`,
    `📣 ${esc(source)}${ad ? ` · ${esc(ad)}` : ''}`,
    ...(hints.length ? ['', '💡 <b>How to answer</b>', ...hints.map((h) => `• ${esc(h)}`)] : []),
    '',
    '<i>Their message is on its way to your WhatsApp.</i>',
    ...(id ? [`<code>${esc(id)}</code>`] : []),
  ].join('\n');
}

/** Never throws. */
export async function sendTelegramLead(db, ev, { id } = {}) {
  const token = telegramToken();
  if (!token) return { sent: false, error: 'telegram_not_configured' };
  try {
    const chat = await resolveChat(db, token);
    if (!chat) return { sent: false, error: 'telegram_not_paired' };
    await tg(token, 'sendMessage', { chat_id: chat.chatId, text: renderTelegram(ev, { id }), parse_mode: 'HTML', disable_web_page_preview: true });
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err?.name === 'TimeoutError' ? 'telegram_timeout' : String(err?.message || 'telegram_error').slice(0, 60) };
  }
}

export { tg };
