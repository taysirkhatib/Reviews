// THIS SIGN-IN: who it is, how far it got and when it ends by itself. SESSION's state is "asking" (the page just opened),
// "out", "code" (the password was right, the 6-digit code comes next), "in", or "failed" (the database didn't answer).
import { checkCode, claimsOf, getSession, onAuthChange, signIn, signOutHere } from "../../src/core/auth";
import { call, onSignedOut } from "./api";
import { forgetAll } from "./ask";
import { ERRORS } from "./errors";
import { ME } from "./me";
import { keepHere, keptHere } from "./here";
import { forgetPicks } from "./picks";
import { store } from "./store";
import { plural } from "./text";

export const SESSION = store({ state: "asking" }); // { state, note (why they are out, or what failed), codes (backup codes left) }

export async function leave(note = "") {
  SESSION.set({ state: "out", note });
  ME.set(null);
  forgetAll();
  forgetPicks();
  asked = { key: "", work: null };
  await signOutHere();
}

// asks the database who this is. Answers the line to show when that went wrong
export async function askMe() {
  told = Date.now();
  const { data, error } = await call("superadmin_me");
  if (error === ERRORS.notAdmin) await leave(error);
  else if (error && !ME.get()) SESSION.set({ state: "failed", note: error });
  else if (data?.signed_out) await leave(ME.get() ? "You were signed out." : "");
  else if (data?.needs_code) SESSION.set({ state: "code", codes: data.codes });
  else if (data) {
    ME.set(data);
    if (SESSION.get().state === "in") return "";
    keepHere(USED, told);
    SESSION.set({ state: "in" });
  }
  return error || "";
}

// once for each token that means something new: another sign-in, or the same one after its 6-digit code
let asked = { key: "", work: null };
function look(session) {
  const { session_id: id, aal } = claimsOf(session);
  const key = id ? `${id}|${aal}` : "";
  if (key && asked.key === key) return asked.work;
  if (!key) {
    if (SESSION.get().state !== "out") leave();
    return null;
  }
  asked = { key, work: askMe() };
  return asked.work;
}

export function start() {
  onSignedOut(() => ME.get() && leave("You were signed out."));
  getSession().then(look, () => look(null));
  // (a moment later: Supabase holds a lock while it tells us)
  const stop = onAuthChange((session) => setTimeout(look, 0, session));
  for (const kind of ["pointerdown", "keydown", "wheel", "touchmove"]) window.addEventListener(kind, used, { passive: true });
  const timer = setInterval(tooLong, 15000);
  document.addEventListener("visibilitychange", tooLong);
  return () => {
    stop();
    for (const kind of ["pointerdown", "keydown", "wheel", "touchmove"]) window.removeEventListener(kind, used);
    clearInterval(timer);
    document.removeEventListener("visibilitychange", tooLong);
  };
}

// email and password. Answers the line to show, or nothing when they were right
export async function enter(email, password) {
  const { data, error } = await signIn(email.trim(), password);
  if (!error) return look(data.session);
  if (error.status === 429) return ERRORS.busy;
  if (!error.status || error.status >= 500) return ERRORS.offline;
  return error.status === 403 ? ERRORS.notAdmin : ERRORS.wrongLogin;
}
// the 6 digits of the codes app
export async function giveCode(factor, digits) {
  const { error } = await checkCode(factor, digits);
  if (!error) return look(await getSession());
  if (error.status === 429) return ERRORS.busy;
  return error.status && error.status < 500 ? ERRORS.wrongCode : ERRORS.offline;
}
// one of the ten codes they saved, when the phone is lost
export async function giveBackupCode(code) {
  const { data, error } = await call("superadmin_use_code", { code });
  if (error) return error;
  if (data.ok) return askMe();
  return data.wait ? "Too many wrong codes. Wait 15 minutes, then try again." : `Wrong code. ${plural(data.left, "try", "tries")} left.`;
}

// ── nothing done for a while: signed out. Every tab of this browser shares the time ──
const USED = "rately-used";
const lastUse = () => Number(keptHere(USED)) || 0;
let told = 0; // when the database last heard that this sign-in is in use
function used() {
  if (!ME.get() || tooLong()) return;
  const now = Date.now();
  if (now - lastUse() > 15000) keepHere(USED, now);
  if (now - told > 60000) askMe();
}
function tooLong() {
  const me = ME.get();
  if (!me || !lastUse() || Date.now() - lastUse() < me.idle * 60000) return false;
  keepHere(USED, "");
  leave("You were signed out because nothing was done for a while.");
  return true;
}
