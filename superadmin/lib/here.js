// WHAT THIS BROWSER REMEMBERS (night colours, the folded menu, when the site was last used); without it the site still works
export function keptHere(key) {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}
export function keepHere(key, value) {
  try {
    if (value === "") localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* the browser doesn't allow it */
  }
}
