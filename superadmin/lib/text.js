// SMALL HELPERS FOR WORDS AND NUMBERS
export const num = (n) => Number(n).toLocaleString("en");
export const plural = (n, word, many = `${word}s`) => `${num(n)} ${Number(n) === 1 ? word : many}`;
export const usd = (n) => `$${Number(n).toLocaleString("en", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
// what AI costs: a report is a fraction of a cent
export const cost = (n) => (n > 0 && n < 0.01 ? "less than $0.01" : `$${Number(n).toFixed(2)}`);
export const oneDigit = (n) => Number(n).toFixed(1);
export const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);
export const sum = (list, of = (v) => v) => list.reduce((total, v) => total + of(v), 0);
// a sentence with its full stop
export const ended = (text) => (/[.!?]$/.test(text) ? text : `${text}.`);
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const MB = 1024 * 1024;
// "12 KB", "3.4 MB", "1.2 GB"
export function size(bytes) {
  if (bytes < MB / 10) return `${Math.max(bytes ? 1 : 0, Math.round(bytes / 1024))} KB`;
  if (bytes < 10 * MB) return `${(bytes / MB).toFixed(1)} MB`;
  return bytes < 1024 * MB ? `${num(Math.round(bytes / MB))} MB` : `${(bytes / 1024 / MB).toFixed(1)} GB`;
}

// the first letters of a name: "Zeina G." is ZG, "Lea" L
export const initials = (name, count = 2) =>
  (String(name).match(/[\p{L}\p{N}]+/gu) || ["?"])
    .slice(0, count)
    .map((word) => word[0].toUpperCase())
    .join("");

// ── addresses ──
// "olive-tree": an address name from a shop's or branch's name
export const slugify = (text) =>
  String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");

// a branch's name in its link and QR codes: its name in small Latin letters, or "branch-2" when it has none (an Arabic
// name), and never one that another branch has
export function linkName(name, taken) {
  const base = slugify(name) || `branch-${taken.length + 1}`;
  let code = base;
  for (let n = 2; taken.includes(code); n++) code = `${base}-${n}`;
  return code;
}

export function linkProblem(code, taken) {
  if (code.length < 2) return "At least 2 characters";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(code)) return "Only small letters, numbers and single dashes";
  return taken.includes(code) ? "Another branch has this link name" : "";
}

export const isEmail = (text) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

// a username of a shop's login (src/core/usernames.js)
export const isUsername = (text) => /^[a-z0-9]+([.-][a-z0-9]+)*$/.test(text) && text.length > 1;

// ── passwords ──
export const MIN_PASSWORD = 12; // the same as in supabase/functions/admin-accounts
export const passwordProblem = (password, whose) =>
  password.length < MIN_PASSWORD ? (whose ? `${whose} needs ${MIN_PASSWORD} characters or more` : `At least ${MIN_PASSWORD} characters`) : "";
// one that is easy to read out: "kfmr-wupd-hbtn-47", from the browser's safe random numbers
export function newPassword() {
  const pick = (from) => {
    const [n] = crypto.getRandomValues(new Uint32Array(1));
    return from[n % from.length];
  };
  const word = () => Array.from({ length: 4 }, () => pick("abcdefghjkmnpqrstuvwxyz")).join("");
  return `${word()}-${word()}-${word()}-${pick("23456789")}${pick("23456789")}`;
}
