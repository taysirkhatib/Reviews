// ACCOUNTS: the server function behind Logins, Admins and Restore in super admin. It makes logins, changes them, sets new
// passwords and removes them: what needs Supabase's secret key, which must never be in a website. Only an admin with full
// control may use it: the database is asked on every call (superadmin_level() in supabase/migrations/005_superadmin_shops.sql).
//
// Put it on Supabase once (README, "Server functions"): Edge Functions > Deploy a new function > Via Editor, name it
// admin-accounts, paste this whole file, Deploy. Then, in the function's settings, switch OFF "Verify JWT": it checks the
// caller itself.
import { createClient } from "npm:@supabase/supabase-js@2";

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// The secret key Supabase gives every function (older projects: service role key; newer: secret keys).
function secretKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    return keys.default ?? Object.values(keys)[0] ?? "";
  } catch {
    return "";
  }
}

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ALONE = { persistSession: false, autoRefreshToken: false };
const db = createClient(SUPABASE_URL, secretKey(), { auth: ALONE });

const MIN_PASSWORD = 12; // the same as in superadmin/lib/text.js
const LEVELS: Record<string, string> = { full: "Full control", billing: "Billing only", view: "View only" };
// the pages a custom login can have: the same as in src/core/loginPages.js
const PAGES: Record<string, string> = {
  overview: "Overview", tables: "Tables", reviews: "Reviews", followup: "Follow-up", customers: "Customers", calendar: "Calendar",
  branches: "Branches", ai: "AI reports", questions: "Questions", effects: "Effects", "reviews-page": "Reviews page",
};

// ── what is refused, in words ──
function refuse(message: string, status = 400): never {
  throw Object.assign(new Error(message), { status });
}
const WORDS: Record<string, string> = {
  email_exists: "This email has a login already.",
  email_address_invalid: "Supabase doesn't accept this email.",
  user_not_found: "This login isn't there any more.",
  weak_password: "This password is too easy to guess.",
  PGRST202: "Run the files in supabase/migrations/ in the SQL Editor first.",
};
// what Supabase answered, or its refusal
function given({ data, error }: { data: Json; error: Json }): Json {
  if (error) refuse(WORDS[error.code] ?? error.message, 500);
  return data;
}
const idOf = (value: unknown, message: string): string =>
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(value)) ? String(value).toLowerCase() : refuse(message);
function emailOf(value: unknown): string {
  const email = String(value ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120 ? email : refuse("Type a full email.");
}
const passwordOf = (value: unknown): string =>
  String(value ?? "").length >= MIN_PASSWORD ? String(value) : refuse(`The password needs ${MIN_PASSWORD} characters or more.`);

// ── the shops' passwords, kept locked (private.login_passwords in 005_superadmin_shops.sql) to send again ──
const lock = async (): Promise<CryptoKey> =>
  crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`rately-logins ${secretKey()}`)), "AES-GCM", false, ["encrypt", "decrypt"]);
async function keep(id: string, password: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const locked = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await lock(), new TextEncoder().encode(password)));
  const { error } = await db.rpc("keep_password", { login: id, locked: btoa(String.fromCharCode(...iv, ...locked)) });
  if (error) console.error("admin-accounts: password not kept:", error.message); // (the login itself works)
}
async function kept(id: string): Promise<string> {
  const locked = given(await db.rpc("kept_password", { login: id }));
  if (!locked) refuse("This password was made before they were kept. Make a new one with the key.");
  const all = Uint8Array.from(atob(locked), (c) => c.charCodeAt(0));
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, await lock(), all.slice(12)));
  } catch {
    return refuse("This password can't be read any more: Supabase's secret key changed. Make a new one with the key.");
  }
}

// ── who is asking ──
type Asker = { id: string; own: Json; note: (kind: string, shop: string | null, what: string, more: string, signOut?: string | null) => Promise<void> };
async function whoAsks(request: Request): Promise<Asker> {
  const token = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  // (as they are signed in, not with the secret key: the database checks the sign-in)
  const own = createClient(SUPABASE_URL, request.headers.get("apikey") ?? "", { auth: ALONE, global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: level, error } = await own.rpc("superadmin_level");
  if (error) refuse(WORDS[error.code] ?? `Your sign-in couldn't be checked (${error.message}). Sign out and in again.`, 401);
  if (!level) refuse("signed_out", 401);
  if (level !== "full") refuse("Your account can't do this.", 403);
  const id = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub;
  // the line in the activity log; signOut: the account that has to sign in again now
  const note: Asker["note"] = async (kind, shop, what, more, signOut = null) => {
    const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
    const { error: lost } = await db.rpc("account_changed", { by: id, kind, shop, what, more, device: request.headers.get("user-agent") ?? "", ip, signed_out: signOut });
    if (lost) console.error("admin-accounts: not in the log:", lost.message);
  };
  return { id, own, note };
}

// ── the logins of a shop ──
// one email is one login, in one shop. but: the login that is being changed
async function free(asker: Asker, email: string, but: string | null = null) {
  const by = given(await asker.own.rpc("superadmin_email_user", { email, but }));
  if (by) refuse(`This email is used by ${by}.`);
}
// what a login may see: { meta: as it is kept in the account, text: for the log }. A custom one has a title ("Cashier"),
// the pages it opens, and a branch or none (every branch). (null takes away what the login had before.)
async function placeOf(shop: string, { role, branch, title, pages }: Json) {
  const found = given(await db.from("shops").select("status").eq("id", shop).maybeSingle());
  if (!found || found.status === "deleted") refuse("This shop isn't there any more.");
  if (role === "owner") return { meta: { role, shop_id: shop, branch_id: null, title: null, pages: null }, text: "owner" };
  if (role !== "branch" && role !== "custom") refuse("Choose what this login may see.");
  const called = String(title ?? "").trim().slice(0, 30);
  const opens = Object.keys(PAGES).filter((page) => Array.isArray(pages) && pages.includes(page));
  if (role === "custom" && !called) refuse("Give this role a name.");
  if (role === "custom" && !opens.length) refuse("Switch on at least one page.");
  const list = opens.map((page) => PAGES[page]).join(", ");
  if (role === "custom" && !branch) return { meta: { role, shop_id: shop, branch_id: null, title: called, pages: opens }, text: `${called} of every branch: ${list}` };
  const id = idOf(branch, "Choose a branch.");
  const its = given(await db.from("branches").select("name").eq("id", id).eq("shop_id", shop).maybeSingle());
  if (!its) refuse("This branch isn't there any more.");
  if (role === "custom") return { meta: { role, shop_id: shop, branch_id: id, title: called, pages: opens }, text: `${called} of ${its.name}: ${list}` };
  return { meta: { role, shop_id: shop, branch_id: id, title: null, pages: null }, text: `manager of ${its.name}` };
}
// a login of this shop, or an admin of this site (shop null), and no other account
async function accountOf(value: unknown, shop: string | null): Promise<Json> {
  const { user } = given(await db.auth.admin.getUserById(idOf(value, "Which login?")));
  const meta = user.app_metadata ?? {};
  if (shop ? meta.shop_id !== shop || meta.role === "superadmin" : meta.role !== "superadmin") refuse(WORDS.user_not_found);
  return user;
}
async function oneFullAdminStays(asker: Asker, but: string) {
  const admins = given(await asker.own.rpc("superadmin_admins"));
  if (!admins.some((admin: Json) => admin.id !== but && admin.level === "full")) refuse("One admin with full control has to stay.");
}

const ACTIONS: Record<string, (body: Json, asker: Asker) => Promise<Json>> = {
  async create({ shop, email, password, ...place }, asker) {
    const shopId = idOf(shop, "Which shop?");
    const typed = emailOf(email);
    const { meta, text } = await placeOf(shopId, place);
    await free(asker, typed);
    // (confirmed: they can sign in at once)
    const { user } = given(await db.auth.admin.createUser({ email: typed, password: passwordOf(password), email_confirm: true, app_metadata: meta }));
    await keep(user.id, password);
    await asker.note("login", shopId, "Added a login", `${typed}, ${text}`);
  },
  async change({ id, shop, email, ...place }, asker) {
    const shopId = idOf(shop, "Which shop?");
    const user = await accountOf(id, shopId);
    const typed = emailOf(email);
    const { meta, text } = await placeOf(shopId, place);
    await free(asker, typed, user.id);
    given(await db.auth.admin.updateUserById(user.id, { email: typed, email_confirm: true, app_metadata: meta }));
    await asker.note("login", shopId, "Changed a login", `${typed === user.email ? typed : `${user.email} → ${typed}`}, ${text}`, user.id);
  },
  async password({ id, shop, password }, asker) {
    const shopId = idOf(shop, "Which shop?");
    const user = await accountOf(id, shopId);
    given(await db.auth.admin.updateUserById(user.id, { password: passwordOf(password) }));
    await keep(user.id, password);
    await asker.note("login", shopId, "Made a new password", user.email, user.id);
  },
  async "show-password"({ id, shop }, asker) {
    const shopId = idOf(shop, "Which shop?");
    const user = await accountOf(id, shopId);
    const password = await kept(user.id);
    await asker.note("login", shopId, "Looked at a password", user.email);
    return { password };
  },
  async delete({ id, shop }, asker) {
    const shopId = idOf(shop, "Which shop?");
    const user = await accountOf(id, shopId);
    given(await db.auth.admin.deleteUser(user.id));
    await asker.note("login", shopId, "Removed a login", user.email);
  },
  // the logins of a backup that was just restored (logins_in_copy() in 007_superadmin_health.sql), with the passwords they had
  async "restore-logins"({ shop, copy, everything }, asker) {
    const shopId = idOf(shop, "Which shop?");
    const list = given(await db.rpc("logins_in_copy", { shop: shopId, copy, everything: everything === true }));
    const back: string[] = [];
    const lost: string[] = [];
    for (const { id, email, hash, meta, missing } of list) {
      const app_metadata = { role: meta.role, shop_id: shopId, branch_id: meta.branch_id ?? null, title: meta.title ?? null, pages: meta.pages ?? null };
      const { error } = missing
        ? await db.auth.admin.createUser({ id, email, password_hash: hash, email_confirm: true, app_metadata })
        : await db.auth.admin.updateUserById(id, { email, email_confirm: true, app_metadata });
      (error ? lost : back).push(email);
      if (error) console.error("admin-accounts: not restored:", error.message);
    }
    if (back.length) await asker.note("login", shopId, back.length > 1 ? `Restored ${back.length} logins` : "Restored a login", back.join(", "));
    if (lost.length) refuse(`Not restored: ${lost.join(", ")}.`);
  },

  // ── the admins of this site ──
  async "admin-add"({ name, email, level, password }, asker) {
    const typed = emailOf(email);
    if (!LEVELS[level]) refuse("Choose a role.");
    await free(asker, typed);
    const app_metadata = { role: "superadmin", level, name: String(name ?? "").trim().slice(0, 60) };
    given(await db.auth.admin.createUser({ email: typed, password: passwordOf(password), email_confirm: true, app_metadata }));
    await asker.note("security", null, "Added an admin", `${app_metadata.name}, ${LEVELS[level].toLowerCase()}`);
  },
  async "admin-change"({ id, name, email, level }, asker) {
    const user = await accountOf(id, null);
    const typed = emailOf(email);
    const called = String(name ?? "").trim().slice(0, 60);
    if (!LEVELS[level]) refuse("Choose a role.");
    if (level !== "full") await oneFullAdminStays(asker, user.id);
    await free(asker, typed, user.id);
    given(await db.auth.admin.updateUserById(user.id, { email: typed, email_confirm: true, app_metadata: { name: called, level } }));
    const { name: before, level: had = "full" } = user.app_metadata;
    const changes = [before !== called && `${before || user.email} → ${called}`, typed !== user.email && `${user.email} → ${typed}`, had !== level && `${called}: ${LEVELS[had]} → ${LEVELS[level]}`];
    await asker.note("security", null, "Changed an admin", changes.filter(Boolean).join(", "));
  },
  async "admin-password"({ id, password }, asker) {
    const user = await accountOf(id, null);
    given(await db.auth.admin.updateUserById(user.id, { password: passwordOf(password) }));
    await asker.note("security", null, "Made a new password for an admin", user.email, user.id);
  },
  async "admin-remove"({ id }, asker) {
    const user = await accountOf(id, null);
    if (user.id === asker.id) refuse("You can't remove your own account.");
    await oneFullAdminStays(asker, user.id);
    given(await db.auth.admin.deleteUser(user.id));
    await asker.note("security", null, "Removed an admin", user.email);
  },
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (request.method !== "POST") refuse("Use POST.", 405);
    const asker = await whoAsks(request);
    const body = await request.json().catch(() => refuse("Bad request."));
    if (!Object.hasOwn(ACTIONS, body.action)) refuse("Unknown action.");
    const answer = await ACTIONS[body.action](body, asker);
    return reply({ ok: true, ...answer });
  } catch (error) {
    const { message, status } = error as Json;
    if (!status) console.error("admin-accounts:", error);
    return reply({ error: status ? message : "Something went wrong. Try again." }, status ?? 500);
  }
});
