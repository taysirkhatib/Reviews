// ADMIN ACCOUNTS: the server function behind Settings > Branches / Accounts. It creates logins, sets new
// passwords and removes accounts: things that need Supabase's secret key, which must never be in the
// website. Only a signed-in admin may use it (checked below on every call).
//
// Put it on Supabase once (README, "Branches"): Edge Functions > Deploy a new function > Via Editor,
// name it admin-accounts, paste this whole file, Deploy. Then, in the function's settings, switch OFF
// "Enforce JWT verification" / "Verify JWT": this function checks the caller itself.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const fail = (message: string, status = 400) => reply({ error: message }, status);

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

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 12; // keep in step with src/admin/settings/lib/helpers.js

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (request.method !== "POST") return fail("Use POST.", 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Who is calling? Their sign-in token must belong to an account whose role is admin right now.
  const token = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: caller, error: callerError } = await admin.auth.getUser(token);
  if (callerError || !caller?.user) return fail("Please sign in again.", 401);
  if (caller.user.app_metadata?.role !== "admin") return fail("Only admins can manage accounts.", 403);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("Bad request.");
  }

  const action = body.action;

  // Settings checks this once, to tell whether the function is set up.
  if (action === "ping") return reply({ ok: true });

  if (action === "create") {
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const role = body.role;
    const branchId = body.branch_id ? String(body.branch_id) : null;
    if (!EMAIL.test(email)) return fail("Enter a valid email address.");
    if (password.length < MIN_PASSWORD) return fail(`The password needs at least ${MIN_PASSWORD} characters.`);
    if (role !== "owner" && role !== "branch" && role !== "admin") return fail("Unknown role.");
    if (role === "branch") {
      if (!branchId) return fail("Pick a branch for this login.");
      const { data: branch, error: branchError } = await admin
        .from("branches")
        .select("id")
        .eq("id", branchId)
        .maybeSingle();
      if (branchError) {
        const denied = branchError.code === "42501" || /permission denied/i.test(branchError.message);
        return fail(
          denied
            ? "The server function can't read the branches yet. Run supabase/schema.sql again in the SQL Editor, then try again."
            : `Couldn't check the branch: ${branchError.message}`,
          500,
        );
      }
      if (!branch) return fail("That branch doesn't exist any more.");
    }
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // they can sign in straight away
      app_metadata: role === "branch" ? { role, branch_id: branchId } : { role },
    });
    if (error) {
      const taken = /already|registered|exists/i.test(error.message);
      return fail(taken ? "An account with this email already exists." : error.message);
    }
    return reply({ ok: true, id: data.user.id, email: data.user.email });
  }

  const userId = String(body.user_id ?? "");
  if (!userId) return fail("Which account?");
  if (userId === caller.user.id) return fail("You can't do that to your own account here.");

  if (action === "password") {
    const password = String(body.password ?? "");
    if (password.length < MIN_PASSWORD) return fail(`The password needs at least ${MIN_PASSWORD} characters.`);
    const { error } = await admin.auth.admin.updateUserById(userId, { password });
    return error ? fail(error.message) : reply({ ok: true });
  }

  if (action === "delete") {
    const { error } = await admin.auth.admin.deleteUser(userId);
    return error ? fail(error.message) : reply({ ok: true });
  }

  return fail("Unknown action.");
});
