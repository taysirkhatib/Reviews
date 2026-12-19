import { getContacts, onReviewsDeleted } from "../../../core/reviews";

// THE CUSTOMERS TAB'S DATA, kept while the dashboard is open, so the tab opens at once when visited again
// (it then refreshes quietly). The dashboard also starts loading it in the background (preloadContacts), so
// it is usually ready before the tab is first opened. One entry per branch choice ("all" or a branch id).

const cache = new Map(); // key → { data, promise }
const keyOf = (branchId) => branchId || "all";

// The reviews already loaded for this branch choice, or null.
export const peekContacts = (branchId) => cache.get(keyOf(branchId))?.data || null;

// Loads (or reuses a load already running). Resolves to { data, error }.
export function loadContacts(branchId) {
  const key = keyOf(branchId);
  const entry = cache.get(key) || {};
  if (entry.promise) return entry.promise;
  const promise = getContacts(branchId).then((result) => {
    const current = cache.get(key) || {};
    cache.set(key, { data: result.error ? current.data || null : result.data, promise: null });
    return result;
  });
  cache.set(key, { ...entry, promise });
  return promise;
}

// Starts a load in the background if nothing is cached yet (errors are left for the tab to show).
export function preloadContacts(branchId) {
  if (!peekContacts(branchId)) loadContacts(branchId).catch(() => {});
}

// A new rating with a phone number: add it to every cached list it belongs to.
export function addContact(review) {
  cache.forEach((entry, key) => {
    if (!entry.data || (key !== "all" && review.branch_id !== key)) return;
    if (!entry.data.some((r) => r.id === review.id)) entry.data = [review, ...entry.data];
  });
}

// Deleted reviews (Clear Data, a deleted branch): forget everything, the next visit loads again.
export const clearContacts = () => cache.clear();
onReviewsDeleted(clearContacts);
