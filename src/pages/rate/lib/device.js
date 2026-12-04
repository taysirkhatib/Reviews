import { BRAND } from "../../../config/brand";
import { RATINGS_PER_HOUR } from "../../../config/settings";

// THIS PHONE: a random anonymous id kept in the browser's local storage (it survives closing the browser
// and restarting the phone), plus the times of its recent ratings so the page can say "you can rate again
// at …" before the customer fills in the form. The database enforces the real limit with the id.
const ID_KEY = `${BRAND.id}_device_id`;
const TIMES_KEY = `${BRAND.id}_rated_at`;
const HOUR_MS = 36e5;

function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // storage blocked (some private modes)
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage blocked: the id lasts until the page closes */
  }
}

// A random v4 UUID (crypto.randomUUID only exists on https / localhost, so build it by hand otherwise).
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

let memoryId = null;
export function getDeviceId() {
  const saved = read(ID_KEY);
  if (saved) return saved;
  memoryId ||= newId();
  write(ID_KEY, memoryId);
  return memoryId;
}

// This phone's ratings in the last hour (timestamps in ms).
function recentRatings() {
  try {
    const times = JSON.parse(read(TIMES_KEY) || "[]");
    return Array.isArray(times) ? times.filter((t) => Date.now() - t < HOUR_MS) : [];
  } catch {
    return [];
  }
}

export function recordRating() {
  write(TIMES_KEY, JSON.stringify([...recentRatings(), Date.now()]));
}

// When this phone may rate again (a Date), or null if it can rate now.
export function nextRatingTime() {
  const times = recentRatings();
  if (times.length < RATINGS_PER_HOUR) return null;
  return new Date(Math.min(...times) + HOUR_MS);
}
