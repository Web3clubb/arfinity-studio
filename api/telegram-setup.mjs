// GET /api/telegram-setup — checks the Telegram alert setup and pairs your chat.
// Open it in a browser after sending your bot the pairing code. Reveals no secrets.
import { clientKey, rateLimited } from '../netlify/lib/leads.mjs';
import { supabaseConfig } from './_lib/funnel.mjs';
import { botUsername, resolveChat, telegramToken, tg } from './_lib/telegram.mjs';

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).send(JSON.stringify({ ok: false }));
  if (rateLimited(`tgsetup:${clientKey(req.headers)}`, { limit: 10, windowMs: 10 * 60 * 1000 })) {
    return res.status(429).send(JSON.stringify({ ok: false, status: 'slow_down' }));
  }
  const token = telegramToken();
  if (!token) {
    return res.status(200).send(JSON.stringify({ ok: false, status: 'missing_token', next: 'Add TELEGRAM_BOT_TOKEN in Vercel (Production) and redeploy.' }));
  }
  const bot = await botUsername(token);
  if (!bot) return res.status(200).send(JSON.stringify({ ok: false, status: 'bad_token', next: 'The bot token was rejected by Telegram. Copy it again from @BotFather.' }));
  try {
    const chat = await resolveChat(supabaseConfig(), token);
    if (!chat) {
      return res.status(200).send(JSON.stringify({
        ok: false,
        status: 'waiting_for_code',
        bot: `@${bot}`,
        messages_seen: resolveChat.lastSeen ?? 0,
        next: `Open https://t.me/${bot} and send the pairing code as a message, then reload this page.`,
      }));
    }
    if (chat.fresh) {
      await tg(token, 'sendMessage', { chat_id: chat.chatId, text: '✅ Arfinity Studio lead alerts are connected. New WhatsApp leads from arfinity.studio/brief will appear here.' });
    }
    return res.status(200).send(JSON.stringify({ ok: true, status: 'connected', bot: `@${bot}` }));
  } catch (err) {
    console.error('[telegram-setup] failed', { error: err?.message });
    return res.status(200).send(JSON.stringify({ ok: false, status: 'error' }));
  }
}
