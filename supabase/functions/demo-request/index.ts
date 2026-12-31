// DEMO REQUESTS: "Book a demo" on Rately's website (marketing/src/sections/demo/Demo.jsx) sends here, and Rately's bot
// writes it to our own Telegram, with "WhatsApp <name>" and "Mark as contacted" under it (telegram-webhook answers that one).
// The bot's token is read from the database (supabase/migrations/003_telegram_shops.sql): this file holds no secret.
//
// Put it on Supabase once (README, "Server functions"): Edge Functions > Deploy a new function > Via Editor, name it
// demo-request, paste this whole file, Deploy. In the function's settings switch OFF "Verify JWT": visitors have no login.
// Then, in Edge Functions > Secrets, add DEMO_CHAT_ID: the chat that gets the requests (send /id to the bot there).
import { createClient } from "npm:@supabase/supabase-js@2";

const HOUR = 3_600_000;
const VISITOR_MAX = 5; // requests in an hour from one internet address
const ALL_MAX = 40; // and from everybody

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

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

// Against floods. Kept in the function's own memory, so it starts again when Supabase restarts the function.
let latest: { visitor: string; at: number }[] = [];
function isTooMany(visitor: string): boolean {
  latest = latest.filter(({ at }) => at > Date.now() - HOUR);
  if (latest.length >= ALL_MAX || latest.filter((one) => one.visitor === visitor).length >= VISITOR_MAX) return true;
  latest.push({ visitor, at: Date.now() });
  return false;
}

// one line of text, without what Telegram would read as formatting
const text = (value: unknown, max: number): string => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const safe = (value: string): string => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const PLANS: Record<string, string> = { standard: "Standard", pro: "Pro" };

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (request.method !== "POST") return reply({ error: "Use POST." }, 405);

  try {
    const given = await request.json().catch(() => null);
    const name = text(given?.name, 60);
    const business = text(given?.business, 80);
    const type = text(given?.type, 30);
    const email = text(given?.email, 120);
    const phone = text(given?.phone, 25);
    const digits = phone.replace(/\D/g, "");
    // the same checks as the form's
    if (!name || !business || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\+[\d ]+$/.test(phone) || !/^\d{10,15}$/.test(digits)) {
      return reply({ error: "Something is missing." }, 400);
    }

    // (Cloudflare, in front of Supabase, writes the first one itself; a visitor can put anything in the second)
    const visitor = request.headers.get("cf-connecting-ip") ?? (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
    if (isTooMany(visitor)) return reply({ error: "Too many requests." }, 429);

    const chat = Deno.env.get("DEMO_CHAT_ID");
    const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", secretKey(), { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: rows, error } = await db.rpc("telegram_webhook_settings");
    const token = rows?.[0]?.bot_token;
    if (!chat || !token) {
      console.error("demo-request:", !chat ? "add the secret DEMO_CHAT_ID" : error?.message ?? "no bot saved yet (telegram_set_bot)");
      return reply({ error: "Not set up yet." }, 503);
    }

    const plan = Object.hasOwn(PLANS, given.plan) ? PLANS[given.plan] : "";
    const message = [
      "☕ <b>NEW DEMO REQUEST</b>\n",
      `👤 <b>${safe(name)}</b>`,
      `🏪 ${safe([business, type].filter(Boolean).join("  ·  "))}`,
      `📞 ${phone}`,
      `✉️ ${safe(email)}`,
      plan && `📦 Chose ${plan}`,
    ].filter(Boolean).join("\n");

    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chat,
        text: message,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        reply_markup: {
          inline_keyboard: [[
            { text: `💬 WhatsApp ${name.split(" ")[0].slice(0, 30)}`, url: `https://wa.me/${digits}` },
            { text: "✅ Mark as contacted", callback_data: "demo" },
          ]],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const answer = await response.json();
    if (!answer.ok) {
      console.error("demo-request: Telegram said:", answer.description);
      return reply({ error: "Not sent." }, 502);
    }
    return reply({ sent: true });
  } catch (error) {
    // (never the address that was called: it holds the bot's token)
    console.error("demo-request:", error instanceof Error ? error.name : "failed");
    return reply({ error: "Not sent." }, 502);
  }
});
