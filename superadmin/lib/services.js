// DO THE SERVICES ANSWER, and how fast: asked from this browser when System health opens, and with "Check now".
import { SUPABASE_KEY, SUPABASE_URL } from "../../src/core/env";
import { ask, call, connectBot } from "./api";
import { hostOf } from "./shops";

// [id, name, what it does]
export const SERVICES = [
  ["rating", "Rating pages", "What guests open from a QR code"],
  ["database", "Database", "Shops, reviews and settings"],
  ["signin", "Sign-in", "Logins and 6-digit codes"],
  ["ai", "AI reports", "Written by OpenAI"],
  ["telegram", "Telegram alerts", "Low reviews, sent by the bot"],
];

const LIMIT = 12000; // ms
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// a page of another address may only tell that it answered, not what
const open = (url, options) => fetch(url, { cache: "no-store", signal: AbortSignal.timeout(LIMIT), ...options });

const CHECKS = {
  async rating(shops) {
    const shop = shops.find((s) => s.status === "active");
    if (!shop) return { ok: null };
    await open(`https://${hostOf(shop)}/`, { mode: "no-cors" });
  },
  database: async () => (await call("superadmin_level")).error,
  async signin() {
    const answer = await open(`${SUPABASE_URL}/auth/v1/health`, { headers: { apikey: SUPABASE_KEY } });
    return answer.ok ? "" : `It answered with error ${answer.status}`;
  },
  // the server function asks OpenAI whether its key works
  ai: async () => (await ask("ai-report", { action: "ping" })).error,
  // the button under the alerts, then the bot: the database asks Telegram about it, and gets the answer a moment later
  async telegram() {
    const { data, error } = await call("superadmin_test_alert");
    if (error) return error;
    const button = await connectBot();
    if (button) return button;
    for (let i = 0; i < 12; i++) {
      await wait(i ? 1000 : 500);
      const { data: answer } = await call("superadmin_alert_answer", { call: data[0].call });
      if (answer?.state === "arrived") return { ms: answer.ms };
      if (answer?.state === "refused") return answer.why;
    }
    return "Telegram didn't answer";
  },
};

// told(id, { ok (null = nothing to ask yet), ms, why }) as each one answers
export const checkServices = (shops, told) =>
  Promise.all(
    SERVICES.map(async ([id]) => {
      const begun = performance.now();
      const answer = await CHECKS[id](shops).catch(() => "It didn't answer");
      const why = typeof answer === "string" ? answer : "";
      told(id, { ok: !why, why, ms: why ? 0 : performance.now() - begun, ...(typeof answer === "object" && answer) });
    })
  );
