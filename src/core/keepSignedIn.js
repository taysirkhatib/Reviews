// KEEP ME SIGNED IN: where this browser keeps the sign-in. Ticked (and in super admin): for the next visits too. Not ticked:
// only as long as this tab is open.
const TAB_ONLY = "rately-tab-only";

function use(name, work) {
  try {
    return work(window[name]);
  } catch {
    return null; // the browser doesn't allow it
  }
}
const place = () => (use("sessionStorage", (tab) => tab.getItem(TAB_ONLY)) ? "sessionStorage" : "localStorage");

// asked just before a sign-in
export const keepSignedIn = (keep) => use("sessionStorage", (tab) => (keep ? tab.removeItem(TAB_ONLY) : tab.setItem(TAB_ONLY, "1")));

// for supabase.js; undefined where nothing can be kept (Supabase then holds the sign-in while the page is open)
export const signInStorage = use("localStorage", Boolean) && {
  getItem: (key) => use(place(), (box) => box.getItem(key)),
  setItem: (key, value) => use(place(), (box) => box.setItem(key, value)),
  removeItem: (key) => use(place(), (box) => box.removeItem(key)),
};
