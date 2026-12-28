// TELEGRAM ALERTS: the two kinds of numbers a branch's alerts go to, and a test alert that waits for Telegram's answer
import { call, connectBot } from "./api";
import { refresh } from "./ask";

export const isOk = {
  user: (text) => /^(\d{5,15})?$/.test(text.trim()),
  chat: (text) => /^(-?\d{5,20})?$/.test(text.trim()),
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const TRIES = 12; // about a second apart; the database asks Telegram in the background

// Sends a test to everyone who gets this shop's alerts, or only one branch's; `told` gets each step:
// [{ call, chat (its name), state: "waiting" | "arrived" | "refused", why }]. Answers what went wrong: nothing
// was sent, or the button under the alerts doesn't work
export async function sendTest(shop, branch, told) {
  const { data, error } = await call("superadmin_test_alert", { shop, branch });
  if (error) return error;
  const button = connectBot();
  let list = data.map((sent) => ({ ...sent, state: "waiting" }));
  told(list);
  for (let i = 0; i < TRIES && list.some((sent) => sent.state === "waiting"); i++) {
    await wait(i ? 1000 : 600);
    list = await Promise.all(
      list.map(async (sent) => {
        if (sent.state !== "waiting") return sent;
        const answer = await call("superadmin_alert_answer", { call: sent.call });
        return answer.data ? { ...sent, ...answer.data } : sent;
      })
    );
    told(list);
  }
  refresh();
  return button;
}
