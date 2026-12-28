// THE FORM OF A NEW SHOP: how it starts, what is still missing in each step, and what goes to the database
import { toSaved } from "../../src/core/questions";
import { COUNTRIES, kindsFor, RESERVED } from "../lib/choices";
import { addMonths, today } from "../lib/days";
import { originalQuestions, readShopLook } from "../lib/start";
import { usernameProblem } from "../lib/shops";
import { linkProblem, passwordProblem, slugify } from "../lib/text";

// [its name, the title over it]
export const STEPS = [
  ["Shop", "The shop"],
  ["Look", "Its look"],
  ["Branches", "Its branches"],
  ["Logins", "Who signs in"],
  ["Go live", "Price and first payment"],
];
export const BRANCHES_MAX = 10;
export const newBranch = () => ({ name: "", code: "", codeTyped: false, username: "" });

// `shops`: a new one starts with the price of the last shop
const [[COUNTRY, , ZONE]] = COUNTRIES;
const freshForm = (shops) => ({
  step: 0,
  name: "",
  slug: "",
  slugTyped: false,
  type: "coffee",
  country: COUNTRY,
  zone: ZONE,
  owner: "",
  phone: "",
  look: null, // as its pages start, until something else is picked
  kinds: kindsFor("coffee"),
  branches: [{ ...newBranch(), name: "Main branch" }],
  username: "owner", // the owner's
  price: String([...shops].sort((a, b) => b.since.localeCompare(a.since)).find((s) => s.price)?.price ?? ""),
  period: "month",
  method: "cash",
  on: "", // the day of the first payment: today
  until: "", // a month (or a year) later
});
// a shop in setup, back in the step where it stopped
export function readForm(shop, shops) {
  const fresh = freshForm(shops);
  const kept = shop?.setup;
  if (!kept) return fresh;
  const branches = Array.isArray(kept.branches) && kept.branches.length ? kept.branches.map((b) => ({ ...newBranch(), ...b })) : fresh.branches;
  return { ...fresh, ...kept, slugTyped: true, look: kept.look && readShopLook(kept.slug, kept.look), kinds: { ...fresh.kinds, ...kept.kinds }, branches };
}

export const lookNow = (form) => form.look || readShopLook(form.slug, null);
export const paidOn = (form) => form.on || today();
export const paidUntil = (form) => form.until || addMonths(paidOn(form), form.period === "year" ? 12 : 1);
export const firstAmount = (form) => (Number(form.price) || 0) * form.branches.length;
// the link names of the other branches
export const otherCodes = (form, i) => form.branches.map((b, k) => (k ? b.code : "main")).filter((_, k) => k !== i);
export const usernamesIn = (form) => [form.username, ...form.branches.map((b) => b.username)].filter(Boolean);

// a name that is typed fills in the address too, until that is typed by hand
export const withName = (form, name) => ({ name, ...(!form.slugTyped && { slug: slugify(name) }) });

export function addressProblem(slug, shops, id) {
  if (!slug) return "Type its address in English letters";
  if (RESERVED.includes(slug)) return "This name is kept for Rately";
  return linkProblem(slug, []) || (shops.some((s) => s.slug === slug && s.id !== id) ? "Another shop has this address" : "");
}
// what one step still needs, or ""
export function stepProblem(step, form, { shops, id, password, managers }) {
  if (step === 0) return !form.name.trim() ? "Type the shop's name" : addressProblem(form.slug, shops, id) || (form.owner.trim() ? "" : "Type the owner's name");
  if (step === 2) return form.branches.some((b) => !b.name.trim()) ? "Every branch needs a name" : form.branches.map((b, i) => (i ? linkProblem(b.code, otherCodes(form, i)) : "")).find(Boolean) || "";
  if (step === 3) {
    const names = usernamesIn(form);
    if (!form.username) return "Type the owner's username";
    if (new Set(names).size < names.length) return "Two logins have the same username";
    return (
      names.map((name) => usernameProblem(name, [])).find(Boolean) ||
      passwordProblem(password, "The owner's password") ||
      managers.map((m) => passwordProblem(m.password, `The password of ${m.username}`)).find(Boolean) ||
      ""
    );
  }
  if (step === 4) return !(Number(form.price) > 0) ? "Type its price" : paidUntil(form) <= paidOn(form) ? "Paid until must be after the payment" : "";
  return "";
}

// ── for the database (superadmin_build_shop and superadmin_go_live in 005_superadmin_shops.sql) ──
export const buildArgs = (form) => ({
  branches: form.branches.map((b, i) => ({ name: b.name.trim(), code: i ? b.code : "main" })),
  settings: { look: lookNow(form), questions: toSaved(originalQuestions(form)), order_types: form.kinds },
});
export const firstPayment = (form) => ({ on: paidOn(form), method: form.method, amount: firstAmount(form), until: paidUntil(form) });
