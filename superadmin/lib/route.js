// THE ADDRESSES of this site, after "#" like the shops' own site:
//   #/                                 Overview
//   #/shops  #/customers  #/billing  #/billing/payments  #/ai  #/health  #/database  #/activity
//   #/admins  #/admins/sessions  #/account
//   #/new                              a new shop; #/new/<shop> carries on with one still in setup
//   #/shop/<shop>/<section>            one shop
import { useSyncExternalStore } from "react";

export const PAGES = ["shops", "customers", "billing", "ai", "health", "database", "activity", "admins", "account", "new", "shop"];

function read() {
  const [page = "", second = "", third = ""] = window.location.hash.replace(/^#\/?/, "").split("/");
  if (page === "shop" && second) return { page, shop: second, section: third || "overview", tab: "" };
  if (!PAGES.includes(page) || page === "shop") return { page: "", shop: "", section: "", tab: "" };
  return page === "new" ? { page, shop: second, section: "", tab: "" } : { page, shop: "", section: "", tab: second };
}

let now = read();
let hash = window.location.hash;
const watchers = new Set();

// A page with something unsaved says so here: guard.ask(leave) is called instead of leaving, and leave() goes on.
export const guard = { ask: null };

const tell = () => {
  hash = window.location.hash;
  now = read();
  watchers.forEach((changed) => changed());
};
window.addEventListener("hashchange", () => {
  if (window.location.hash === hash) return;
  if (!guard.ask) return tell();
  const wanted = window.location.hash;
  // back to the page they are on, until they answer
  window.history.replaceState(null, "", hash || "#/");
  guard.ask(() => {
    guard.ask = null;
    go(wanted);
  });
});
window.addEventListener("beforeunload", (event) => {
  if (guard.ask) event.preventDefault();
});

// calls back whenever another page opens (not while a page asks to stay)
export function onRoute(changed) {
  watchers.add(changed);
  return () => watchers.delete(changed);
}
export const useRoute = () => useSyncExternalStore(onRoute, () => now);

// go("#/shops"); `replace` when the address before should not come back with Back
export function go(to, { replace = false } = {}) {
  if (to === window.location.hash) return;
  if (!replace) return void (window.location.hash = to);
  window.history.replaceState(null, "", to);
  tell();
}
export const shopHref = (shop, section = "overview") => `#/shop/${shop.slug}/${section}`;
