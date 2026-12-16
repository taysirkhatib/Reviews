// THE PAGES AND THEIR ADDRESSES. Everything after "#" so the site works on any static host, in any folder.
//   /                      the rating page (a branch's QR code adds ?branch=<code>)
//   /#/reviews             the reviews page: ratings, what guests love, picked comments (?branch= works too)
//   /#/feedback            suggestions & complaints (?branch= works too)
//   /#/login               owner / staff sign-in
//   /#/dashboard           the dashboard (Overview); its tabs: /#/dashboard/reviews, /follow-up, /feedback, /calendar,
//                          /branches, /ai-reports (the last two: owners and admins)
//   /#/settings            Settings (admins only), the section opened last; each section has its own address:
//                          /#/settings/branches, /accounts, /questions, /effects, /reviews-page, /feedback-page, /data
// Old links (/#/admin, /#/admin/dashboard) still work: they forward to the new addresses.
// Signing in, not the address, is what protects the data: the database checks every request (supabase/roles.sql).

export const LOGIN = "#/login";
export const DASHBOARD = "#/dashboard";
export const SETTINGS = "#/settings";
export const REVIEWS_PAGE = "#/reviews";
export const FEEDBACK_PAGE = "#/feedback";

// dashboard tab → its address
export const TAB_ROUTES = {
  overview: DASHBOARD,
  reviews: `${DASHBOARD}/reviews`,
  followup: `${DASHBOARD}/follow-up`,
  feedback: `${DASHBOARD}/feedback`,
  calendar: `${DASHBOARD}/calendar`,
  branches: `${DASHBOARD}/branches`,
  ai: `${DASHBOARD}/ai-reports`,
};

// Settings section → its address
export const SETTINGS_ROUTES = {
  branches: `${SETTINGS}/branches`,
  accounts: `${SETTINGS}/accounts`,
  questions: `${SETTINGS}/questions`,
  effects: `${SETTINGS}/effects`,
  "reviews-page": `${SETTINGS}/reviews-page`,
  "feedback-page": `${SETTINGS}/feedback-page`,
  data: `${SETTINGS}/data`,
};

const OLD_ROUTES = { "#/admin": LOGIN, "#/admin/dashboard": DASHBOARD };

// the address without anything after "?" (e.g. "#/dashboard?x" → "#/dashboard")
export const routeOf = (hash) => hash.split("?")[0].replace(/\/+$/, "");

const under = (path, base) => path === base || path.startsWith(`${base}/`);

// Which customer page an address shows: "reviews", "feedback" or "rate" (the rating page, also for any
// address the site doesn't know).
export function customerPageOf(hash) {
  const path = routeOf(hash);
  if (path === REVIEWS_PAGE) return "reviews";
  if (path === FEEDBACK_PAGE) return "feedback";
  return "rate";
}

// Is this address part of the owner area (the part downloaded only when opened)?
export function isOwnerArea(hash) {
  const path = routeOf(hash);
  return [LOGIN, DASHBOARD, SETTINGS, "#/admin"].some((base) => under(path, base));
}

// The dashboard tab an address shows, or null if it isn't a dashboard address we know.
export function tabOf(hash) {
  const path = routeOf(hash);
  return Object.keys(TAB_ROUTES).find((tab) => TAB_ROUTES[tab] === path) || null;
}

// The Settings section an address shows, or null (plain /#/settings, or not a Settings address).
export function settingsTabOf(hash) {
  const path = routeOf(hash);
  return Object.keys(SETTINGS_ROUTES).find((key) => SETTINGS_ROUTES[key] === path) || null;
}

// Is this a Settings address (any section)?
export const isSettings = (hash) => under(routeOf(hash), SETTINGS);

// Where an old or unknown owner-area address should go instead (null = it's fine as it is).
export function tidyRoute(hash) {
  const path = routeOf(hash);
  if (OLD_ROUTES[path]) return OLD_ROUTES[path];
  if (under(path, "#/admin")) return LOGIN;
  if (under(path, DASHBOARD) && !tabOf(path)) return DASHBOARD;
  if (under(path, SETTINGS) && path !== SETTINGS && !settingsTabOf(path)) return SETTINGS;
  if (under(path, LOGIN) && path !== LOGIN) return LOGIN;
  return null;
}

// Go to an address. replace: swap the current history entry (redirects), so Back doesn't bounce.
export function go(hash, { replace = false, top = false } = {}) {
  if (replace) window.location.replace(hash);
  else window.location.hash = hash;
  if (top) window.scrollTo(0, 0);
}

// The page someone asked for before signing in, kept for this tab only, so they land there after signing in.
const AFTER_LOGIN = "after-login";

export function rememberPage(hash) {
  const path = routeOf(hash);
  if (path === SETTINGS || settingsTabOf(path) || tabOf(path)) {
    try {
      sessionStorage.setItem(AFTER_LOGIN, path);
    } catch {
      // storage blocked: they land on the dashboard instead
    }
  }
}

export function rememberedPage() {
  try {
    const path = sessionStorage.getItem(AFTER_LOGIN) || "";
    return path === SETTINGS || settingsTabOf(path) || tabOf(path) ? path : null;
  } catch {
    return null;
  }
}

export function forgetPage() {
  try {
    sessionStorage.removeItem(AFTER_LOGIN);
  } catch {
    // nothing to forget
  }
}
