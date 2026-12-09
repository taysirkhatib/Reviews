// SLOWING DOWN PASSWORD GUESSING on the login page: after MAX_TRIES wrong passwords in a row, the form waits
// LOCK_MS before the next try. Kept in this browser (so reloading doesn't reset it); a correct sign-in clears it.
// This only slows a person at the page; Supabase Auth's own rate limits guard the server itself.
import { BRAND } from "../../config/brand";

export const MAX_TRIES = 5;
export const LOCK_MS = 60 * 1000;
const KEY = `${BRAND.id}-login-tries`;

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return { fails: Number(saved?.fails) || 0, until: Number(saved?.until) || 0 };
  } catch {
    return { fails: 0, until: 0 };
  }
}

function write(value) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // storage blocked (private mode): the wait then lasts only while the page is open
  }
}

// When the current wait ends (a time in ms), or 0 if the form may be used.
export function lockedUntil() {
  const { until } = read();
  return until > Date.now() ? until : 0;
}

// Count a wrong password. Returns { until } when this one starts the wait, else { left } tries before it.
export function recordFailure() {
  const fails = read().fails + 1;
  if (fails >= MAX_TRIES) return lockNow();
  write({ fails, until: 0 });
  return { left: MAX_TRIES - fails };
}

// Start the wait now (also when Supabase itself says there were too many tries).
export function lockNow() {
  const until = Date.now() + LOCK_MS;
  write({ fails: 0, until });
  return { until };
}

export function clearFailures() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing saved
  }
}
