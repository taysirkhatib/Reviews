// SIGN-IN AND ROLES: the only file that talks to Supabase Auth.
import { keepSignedIn } from "./keepSignedIn";
import { secondClient, supabase } from "./supabase";

export const getSession = async () => (await supabase.auth.getSession()).data.session;
// keep: also for the next visits (keepSignedIn.js)
export function signIn(email, password, keep = true) {
  keepSignedIn(keep);
  return supabase.auth.signInWithPassword({ email, password });
}
export const signOut = () => supabase.auth.signOut();
export const signOutHere = () => supabase.auth.signOut({ scope: "local" }); // their other devices stay signed in

// The signed-in account's role (supabase/migrations/001_shops.sql): "superadmin", "owner", "branch", "custom" or "" (no access).
export const roleOf = (session) => session?.user?.app_metadata?.role || "";
// The pages a custom login opens (loginPages.js); null for the other roles.
export const pagesOf = (session) => (roleOf(session) === "custom" ? session.user.app_metadata.pages || [] : null);

// What the sign-in's token says: { session_id, aal, … }. aal is "aal2" once the 6-digit code was given too, "aal1" with
// the password only. The super admin needs "aal2": without it the database shows nothing.
export function claimsOf(session) {
  try {
    return JSON.parse(atob(session.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return {};
  }
}

// ── 2-STEP SIGN-IN (the super admin): a 6-digit code from an authenticator app on the phone ──
// The authenticator already set up: { factorId }, or { factorId: null } when there is none yet (then setUpCode()).
export async function codeFactor() {
  const { data, error } = await supabase.auth.mfa.listFactors();
  return { factorId: data?.totp?.[0]?.id ?? null, error };
}

// The first time, or on another phone: a new authenticator to scan. { factorId, qr (an image address), secret (to type in
// instead), error }
export async function setUpCode() {
  const { data: list } = await supabase.auth.mfa.listFactors();
  // a setup started before and never finished: start it again
  for (const factor of list?.all ?? []) {
    if (factor.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: factor.id });
  }
  // (each needs its own name; the app on the phone shows the issuer)
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Rately ${new Date().toISOString()}`, issuer: "Rately" });
  return { factorId: data?.id ?? null, qr: data?.totp?.qr_code ?? "", secret: data?.totp?.secret ?? "", error };
}
// An authenticator that isn't used any more (the old phone, once the new one works). Returns { error }.
export const removeFactor = (factorId) => supabase.auth.mfa.unenroll({ factorId });

// Checks a 6-digit code. Right: the sign-in becomes "aal2" (onAuthChange calls back). Returns { error }.
export const checkCode = (factorId, code) => supabase.auth.mfa.challengeAndVerify({ factorId, code });

// Is this the password this account has now? Asked beside this sign-in, which stays as it is. Returns { error }.
export async function checkPassword(email, password) {
  const { auth } = secondClient();
  const { error } = await auth.signInWithPassword({ email, password });
  if (!error) await auth.signOut({ scope: "local" });
  return { error };
}

// A new password for the account that is signed in. Returns { error }.
export const setPassword = (password) => supabase.auth.updateUser({ password });

// Calls back whenever someone signs in or out (and when the session renews). Returns an unsubscribe function.
// (It asks for this tab's own session, a moment later because Supabase holds a lock while it tells us: another tab's sign-in
// is told here too, and may be kept in that tab only.)
export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange(() => setTimeout(async () => callback(await getSession())));
  return () => data.subscription.unsubscribe();
}
