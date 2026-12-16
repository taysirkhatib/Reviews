// Small helpers for the Settings page.
import { LOGIN } from "../../../core/routes";

// The rating page's address for a branch: its QR code points here. The default branch uses the plain
// site address (so QR codes printed before branches existed keep working); others add ?branch=<code>.
// type: an order type (config/orderTypes.js) adds ?type=<key>: one QR code for in-house, one for takeaway.
export function reviewLink(branch, type = null) {
  const url = new URL(window.location.href);
  url.hash = "";
  url.search = "";
  if (branch && !branch.is_default) url.searchParams.set("branch", branch.code);
  if (type) url.searchParams.set("type", type);
  return url.href.replace(/#$/, "");
}

// The address of another customer page (route "#/reviews" or "#/feedback"), for the whole site or one branch.
export function pageLink(route, branchCode = null) {
  const url = new URL(window.location.href);
  url.search = "";
  if (branchCode) url.searchParams.set("branch", branchCode);
  url.hash = route;
  return url.href;
}

// The same without https://, for showing on screen.
export const shortLink = (link) => link.replace(/^https?:\/\//, "");

// "Downtown Beirut" → "downtown-beirut": the branch's link name (letters, numbers and dashes).
export const CODE_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const slugify = (text) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 40)
    .replace(/-+$/, "");

// What's wrong with a link name, or "" if it's fine.
export function codeProblem(code, branches = [], ignoreId = null) {
  if (!code) return "Choose a link name.";
  if (code.length < 2) return "At least 2 characters.";
  if (!CODE_PATTERN.test(code)) return "Only small letters, numbers and single dashes (not at the start or end).";
  if (branches.some((b) => b.code === code && b.id !== ignoreId)) return "Another branch already uses this link name.";
  return "";
}

// A strong password that is easy to read out or type: 12 characters, no look-alikes (0/O, 1/l/I).
const PASSWORD_CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function generatePassword() {
  const picks = [...crypto.getRandomValues(new Uint32Array(12))].map((n) => PASSWORD_CHARS[n % PASSWORD_CHARS.length]);
  return `${picks.slice(0, 4).join("")}-${picks.slice(4, 8).join("")}-${picks.slice(8).join("")}`;
}
export const MIN_PASSWORD = 12; // keep in step with supabase/functions/admin-accounts

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Copies text to the clipboard (with a fallback for http:// addresses). Resolves to true if it worked.
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      /* not allowed */
    }
    area.remove();
    return copied;
  }
}

// "Signed in 2 days ago" / "Never signed in".
const UNITS = [
  ["year", 31536e6],
  ["month", 2592e6],
  ["week", 6048e5],
  ["day", 864e5],
  ["hour", 36e5],
  ["minute", 6e4],
];
export function lastSeen(iso) {
  if (!iso) return "Never signed in";
  const diff = new Date(iso).getTime() - Date.now();
  const [unit, ms] = UNITS.find(([, size]) => Math.abs(diff) >= size) || ["minute", 6e4];
  return `Signed in ${new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(Math.round(diff / ms), unit)}`;
}

export const ROLE_NAMES = { admin: "Admin", owner: "Owner", branch: "Branch", "": "No access" };

// Where staff sign in (the owner area).
export function signInLink() {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = LOGIN;
  return url.href;
}

// The text COPY LOGIN DETAILS puts on the clipboard, ready to paste into a message.
export const loginDetails = ({ company, branchName, email, password }) =>
  [
    branchName ? `${company} · ${branchName}` : company,
    `Sign in: ${signInLink()}`,
    `Email: ${email}`,
    ...(password ? [`Password: ${password}`] : []),
  ].join("\n");
