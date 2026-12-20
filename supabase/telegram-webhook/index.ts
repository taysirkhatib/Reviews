// TELEGRAM WEBHOOK: the "Mark as contacted" button under each Telegram alert (supabase/telegram.sql).
// A press comes here from Telegram; the rating is then marked "contacted", as the dashboard's Follow-up does.
// The bot token, chat id and the button's password stay in the database: this file holds no secret.
//
// Put it on Supabase once (README, "Telegram alerts"): Edge Functions > Deploy a new function > Via Editor,
// name it telegram-webhook, paste this whole file, Deploy. In the function's settings switch OFF
// "Enforce JWT verification" / "Verify JWT" (Telegram can't sign in; the password below is checked instead).
// Then open the function's address in a browser once: it connects the button to Telegram.
//
// Safety: a press counts only with the password Telegram was given (random, made by telegram.sql) and only
// from the chat the alerts go to. It can only tick "contacted" on one rating: nothing else can be changed.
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
  new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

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

type Settings = { bot_token: string; chat_id: string; webhook_secret: string; webhook_url: string | null };

Deno.serve(async (request) => {
  const supabaseUrl = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/+$/, "");
  const db = createClient(supabaseUrl, secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // the saved settings; none while the alerts are switched off
  const { data: rows, error: settingsError } = await db.rpc("telegram_webhook_settings");
  if (settingsError) {
    console.error("telegram_webhook_settings:", settingsError.message);
    return page("❌ Can't read the Telegram settings. Run supabase/telegram.sql again in the SQL Editor.", 500);
  }
  const settings: Settings | undefined = rows?.[0];

  // one call to Telegram; never throws, never waits more than 10 seconds
  const telegram = async (method: string, body: unknown): Promise<{ ok: boolean; description?: string }> => {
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

  // ── Opened in a browser: tell Telegram to send button presses here (the first time only; after that
  // telegram.sql connects it again by itself, so opening the page again changes nothing) ──
  if (request.method === "GET") {
    if (!settings?.bot_token) {
      return page("⏸ Telegram alerts are off. Turn them on with supabase/telegram.sql, then open this page again.");
    }
    if (settings.webhook_url) return page("✅ Button already connected.");
    const url = `${supabaseUrl}/functions/v1/telegram-webhook`;
    const answer = await telegram("setWebhook", {
      url,
      secret_token: settings.webhook_secret,
      allowed_updates: ["callback_query"],
    });
    if (!answer.ok) return page(`❌ Telegram said: ${answer.description ?? "unknown error"}`, 502);
    const { error } = await db.rpc("telegram_webhook_connected", { url });
    if (error) console.error("telegram_webhook_connected:", error.message);
    return page("✅ Button connected. Press it under the sample message in Telegram to try it.");
  }

  if (request.method !== "POST") return page("Use GET or POST.", 405);

  // ── A button press from Telegram ──
  // Alerts off: nothing is done. Telegram still gets 200, so it doesn't keep sending the press again.
  if (!settings?.webhook_secret) return page("off");
  if (!samePassword(request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "", settings.webhook_secret)) {
    return page("Forbidden", 403);
  }

  // From here on Telegram always gets 200: an answer it doesn't like makes it send the same press again.
  try {
    const update = await request.json().catch(() => null);
    const press = update?.callback_query;
    if (!press?.id) return page("ok");

    const reply = (text: string) => telegram("answerCallbackQuery", { callback_query_id: press.id, text });

    // only presses in the chat the alerts go to
    const message = press.message;
    if (String(message?.chat?.id ?? "") !== String(settings.chat_id)) {
      await reply("This button only works in the alerts chat.");
      return page("ok");
    }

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
    } else if (reviewId === "test") {
      await reply("The button works. This was a sample, so nothing was changed.");
      await markPressed();
    } else if (UUID.test(reviewId)) {
      const { data: result, error } = await db.rpc("telegram_mark_contacted", { review: reviewId });
      if (error) {
        console.error("telegram_mark_contacted:", error.message);
        await reply("Could not save. Please try again in a moment.");
      } else if (result === "missing") {
        await reply("This rating no longer exists.");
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
