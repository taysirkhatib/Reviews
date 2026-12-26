// WHAT NEEDS ATTENTION, worked out from the list of shops: a late payment first, then what is broken, then what is quiet.
import { dayOf, gap, today } from "./days";
import { can } from "./me";
import { amountDue, inTime, lateText, owed, ownerSeen, ownersOf, rating, seenText, setupStep, stateOf } from "./shops";
import { plural, usd } from "./text";

const DROP = 0.4; // a branch's average this much under its four weeks before, with enough reviews to mean something
const ENOUGH = 20;
const AWAY = 14; // days without an owner signing in

// [{ key, rank, tone, shop, name, what, to (the part of the shop where it is solved, "" = the new shop's steps), act, branch }]
export function needsOf(shops) {
  const list = [];
  for (const shop of shops) {
    const state = stateOf(shop);
    const add = (rank, tone, what, to, act, branch) =>
      list.push({ key: `${shop.id}${act}${branch?.id || ""}`, rank, tone, shop, name: branch ? `${shop.name}, ${branch.name}` : shop.name, what, to, act, branch });
    if (state === "late") add(0, "late", `${lateText(shop)}, ${usd(owed(shop))}`, "billing", "pay");
    if (state === "soon") add(3, "soon", `Pays ${usd(amountDue(shop))} ${inTime(gap(shop.until, today()))}`, "billing", "remind");
    if (!can("see")) continue; // billing sees the money only
    if (state === "setup") add(4, "setup", `In setup, step ${setupStep(shop) + 1} of 5`, "", "resume");
    if (shop.status !== "active") continue;

    if (!ownersOf(shop).length) add(1, "late", "Nobody can sign in as owner", "logins", "owner");
    if (shop.alerts.on && shop.alerts.trouble) add(1, "late", `Telegram alerts stopped ${seenText(shop.alerts.trouble).toLowerCase()}`, "alerts", "alerts");
    if (shop.ai.failed) add(1, "late", `${plural(shop.ai.failed, "AI report")} failed`, "reports", "reports");
    for (const branch of shop.branches.filter((b) => b.open)) {
      const [n, now] = branch.week;
      const before = branch.before[1];
      if (n >= ENOUGH && before - now >= DROP) add(1, "late", `Average fell from ${rating(before)} to ${rating(now)} this week`, "summary", "see", branch);
    }
    if (!shop.n5 && shop.nBefore) add(2, "soon", `No reviews for ${gap(today(), shop.last)} days`, "branches", "codes");
    const seen = ownerSeen(shop);
    if (ownersOf(shop).length && (seen === null ? gap(today(), dayOf(shop.since)) > 3 : seen >= AWAY)) {
      add(2, "soon", `${shop.owner} ${seen === null ? "never signed in" : `hasn't signed in for ${seen} days`}`, "logins", "message");
    }
  }
  return list.sort((a, b) => a.rank - b.rank);
}
