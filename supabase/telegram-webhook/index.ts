// TELEGRAM WEBHOOK: Rately's bot (supabase/migrations/003_telegram_shops.sql). Telegram sends here:
//   - "/link CODE" in a chat: that chat now gets the alerts of the shop the code was made for (super admin)
//   - "/id" in a chat, or Start: the bot answers the chat's ID and the person's, for super admin > Branches > Telegram
//   - a press on "Mark as contacted" under an alert: the rating is marked, as the dashboard's Follow-up does
//   - the same press under a demo request from Rately's website (supabase/functions/demo-request): only the button changes
// The bot token, the chats and the password stay in the database: this file holds no secret.
//
// Put it on Supabase once (README, "Telegram alerts"): Edge Functions > Deploy a new function > Via Editor,
// name it telegram-webhook, paste this whole file, Deploy. In the function's settings switch OFF
// "Enforce JWT verification" / "Verify JWT" (Telegram can't sign in; the password below is checked instead).
// Then open super admin > System health (or the function's address in a browser): it connects the bot to this function, and
// again whenever that broke.
//
// Safety: a message or press counts only with the password Telegram was given (random, made by 003). A press
// counts only in a chat that gets its branch's alerts, and can only tick "contacted" on one rating. A code links once,
// within 24 hours.
import { createClient } from "npm:@supabase/supabase-js@2";

// The secret key Supabase gives every function (older projects: service role key; newer: secret keys).
function secretKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    return keys.default ?? Object.values(keys)[0] ?? "";
  } catch {
    return "";
  }
}

const page = (text: string, status = 200) =>
  new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Access-Control-Allow-Origin": "*" } });

// compares two passwords without giving away, by timing, how much of one matched
function samePassword(given: string, real: string): boolean {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(real);
  if (a.length !== b.length || b.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Settings = { bot_token: string; webhook_secret: string; webhook_url: string | null };
const LINK = /^\/(?:link|start)(?:@\w+)?(?:\s+(\S+))?$/i; // "/link CODE", or "/start CODE" from t.me/<bot>?startgroup=CODE
const IDS = /^\/(?:id|start)(?:@\w+)?$/i;

Deno.serve(async (request) => {
  const supabaseUrl = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/+$/, "");
  const db = createClient(supabaseUrl, secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // the saved settings; none until the bot is saved (telegram_set_bot)
  const { data: rows, error: settingsError } = await db.rpc("telegram_webhook_settings");
  if (settingsError) {
    console.error("telegram_webhook_settings:", settingsError.message);
    return page("❌ Can't read the Telegram settings. Run supabase/migrations/003_telegram_shops.sql in the SQL Editor.", 500);
  }
  const settings: Settings | undefined = rows?.[0];

  // one call to Telegram; never throws, never waits more than 10 seconds
  const telegram = async (method: string, body: unknown): Promise<{ ok: boolean; error_code?: number; description?: string }> => {
    try {
      const response = await fetch(`https://api.telegram.org/bot${settings!.bot_token}/${method}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      const answer = await response.json();
      if (!answer.ok) console.error(`Telegram ${method}:`, answer.description);
      return answer;
    } catch (error) {
      console.error(`Telegram ${method}:`, String(error));
      return { ok: false, description: "Telegram didn't answer. Try again in a minute." };
    }
  };

  // ── Opened in a browser, or by super admin (System health, a test alert): tell Telegram to send messages and button
  // presses here. Every time, not only the first: that repairs a connection that was lost or never made ──
  if (request.method === "GET") {
    if (!settings?.bot_token) {
      return page("⏸ No bot yet. Save it first (supabase/migrations/003_telegram_shops.sql, step 1), then open this page again.");
    }
    const url = `${supabaseUrl}/functions/v1/telegram-webhook`;
    const answer = await telegram("setWebhook", {
      url,
      secret_token: settings.webhook_secret,
      allowed_updates: ["message", "callback_query"],
    });
    // (429: it was told a moment ago)
    if (!answer.ok && answer.error_code !== 429) return page(`❌ Telegram said: ${answer.description ?? "unknown error"}`, 502);
    if (settings.webhook_url !== url) {
      const { error } = await db.rpc("telegram_webhook_connected", { url });
      if (error) console.error("telegram_webhook_connected:", error.message);
    }
    return page("✅ Bot connected. Link a shop's chat with a code from super admin (/link CODE in the chat).");
  }

  if (request.method !== "POST") return page("Use GET or POST.", 405);

  // ── A message or a button press from Telegram ──
  // No bot saved: nothing is done. Telegram still gets 200, so it doesn't keep sending the same update again.
  if (!settings?.webhook_secret) return page("off");
  if (!samePassword(request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "", settings.webhook_secret)) {
    return page("Forbidden", 403);
  }

  // From here on Telegram always gets 200: an answer it doesn't like makes it send the same press again.
  try {
    const update = await request.json().catch(() => null);

    const said = String(update?.message?.text ?? "").trim();
    // "/id": the numbers that super admin asks for. (Somebody who writes as the group has no number of their own.)
    if (IDS.test(said)) {
      const { chat, from, sender_chat: asGroup } = update.message;
      const text = [
        chat.type !== "private" && `This chat's ID: <code>${chat.id}</code>`,
        from && !asGroup && `Your user ID: <code>${from.id}</code>`,
      ].filter(Boolean).join("\n");
      await telegram("sendMessage", { chat_id: chat.id, text, parse_mode: "HTML" });
      return page("ok");
    }

    // "/link CODE": the bot answers in that chat
    const link = said.match(LINK);
    if (link) {
      const chat = update.message.chat;
      let text = "To get a shop's low ratings here, send /link and the code from Rately, like: /link 3F9A1C07B2";
      if (link[1]) {
        const title = chat.title ?? [chat.first_name, chat.last_name].filter(Boolean).join(" ");
        const { data: rows, error } = await db.rpc("telegram_link_chat", { code: link[1], chat: String(chat.id), title });
        if (error) console.error("telegram_link_chat:", error.message);
        const shop = rows?.[0];
        text = error
          ? "Could not link this chat. Please try again in a moment."
          : shop
          ? `✅ Linked to ${shop.shop_name}. Ratings of ${shop.max_stars} star${shop.max_stars === 1 ? "" : "s"} or less will arrive here.`
          : "This code is wrong, used or older than 24 hours. Ask Rately for a new one.";
      }
      await telegram("sendMessage", { chat_id: chat.id, text });
      return page("ok");
    }

    const press = update?.callback_query;
    if (!press?.id) return page("ok");

    const reply = (text: string) => telegram("answerCallbackQuery", { callback_query_id: press.id, text });
    const message = press.message;

    // the button becomes "Contacted by <who pressed it>"
    const markPressed = () =>
      telegram("editMessageReplyMarkup", {
        chat_id: message.chat.id,
        message_id: message.message_id,
        reply_markup: {
          inline_keyboard: [[{
            text: press.from?.first_name ? `Contacted by ${String(press.from.first_name).slice(0, 40)}` : "Contacted",
            callback_data: "done",
          }]],
        },
      });

    const data = String(press.data ?? "");
    const reviewId = data.startsWith("contacted:") ? data.slice("contacted:".length) : "";

    if (data === "done") {
      await reply("Already marked as contacted.");
    } else if (data === "demo") {
      await reply("Marked as contacted.");
      await markPressed();
    } else if (UUID.test(reviewId)) {
      // only in a chat that gets its branch's alerts (checked by the database)
      const { data: result, error } = await db.rpc("telegram_mark_contacted", {
        review: reviewId,
        chat: String(message?.chat?.id ?? ""),
      });
      if (error) {
        console.error("telegram_mark_contacted:", error.message);
        await reply("Could not save. Please try again in a moment.");
      } else if (result === "missing") {
        await reply("This rating was deleted, or this chat no longer gets its alerts.");
      } else {
        await reply(result === "already" ? "Already marked as contacted." : "Marked as contacted.");
        await markPressed();
      }
    } else {
      await reply("This button is no longer valid.");
    }
  } catch (error) {
    console.error("button press:", String(error));
  }
  return page("ok");
});
