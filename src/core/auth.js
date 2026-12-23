// SIGN-IN AND ROLES: the only file that talks to Supabase Auth.
import { supabase } from "./supabase";

export const getSession = async () => (await supabase.auth.getSession()).data.session;
export const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password });
export const signOut = () => supabase.auth.signOut();

// The signed-in account's role (supabase/migrations/001_shops.sql): "superadmin", "owner", "branch" or "" (no access).
export const roleOf = (session) => session?.user?.app_metadata?.role || "";

// How far this sign-in got: "aal2" once the 6-digit code was given too, "aal1" with the password only. The super
// admin needs "aal2": without it the database shows nothing.
export function levelOf(session) {
  try {
    return JSON.parse(atob(session.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal || "";
  } catch {
    return "";
  }
}

// ── 2-STEP SIGN-IN (the super admin): a 6-digit code from an authenticator app on the phone ──
// The authenticator already set up: { factorId }, or { factorId: null } when there is none yet (then setUpCode()).
export async function codeFactor() {
  const { data, error } = await supabase.auth.mfa.listFactors();
  return { factorId: data?.totp?.[0]?.id ?? null, error };
}

// The first time: a new authenticator to scan. { factorId, qr (an image address), secret (to type in instead), error }
export async function setUpCode() {
  const { data: list } = await supabase.auth.mfa.listFactors();
  // a setup started before and never finished: start it again
  for (const factor of list?.all ?? []) {
    if (factor.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: factor.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Rately" });
  return { factorId: data?.id ?? null, qr: data?.totp?.qr_code ?? "", secret: data?.totp?.secret ?? "", error };
}

// Checks a 6-digit code. Right: the sign-in becomes "aal2" (onAuthChange calls back). Returns { error }.
export const checkCode = (factorId, code) => supabase.auth.mfa.challengeAndVerify({ factorId, code });

// Calls back whenever someone signs in or out (and when the session renews). Returns an unsubscribe function.
export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}
