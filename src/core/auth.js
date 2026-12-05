// SIGN-IN AND ROLES: the only file that talks to Supabase Auth.
import { supabase } from "./supabase";

export const getSession = async () => (await supabase.auth.getSession()).data.session;
export const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password });
export const signOut = () => supabase.auth.signOut();

// The signed-in account's role, set with supabase/roles.sql: "admin", "owner" or "" (no access).
export const roleOf = (session) => session?.user?.app_metadata?.role || "";

// Calls back whenever someone signs in or out (and when the session renews). Returns an unsubscribe function.
export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}
