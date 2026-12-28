// WHAT PEOPLE ARE TOLD WHEN SOMETHING GOES WRONG: every error line of this site is here, or is a plain sentence that the
// database or a server function wrote itself (its "raise exception")
import { isMissingSetup } from "../../src/errors/database";

const CONNECTION = "Check your internet connection, then try again.";
export const ERRORS = {
  offline: `Couldn't connect. ${CONNECTION}`,
  slow: "The server took too long to answer. Try again.",
  database: "The database needs a one-time update: run the files in supabase/migrations/ in Supabase > SQL Editor (see README.md), then reload this page.",
  server: "This needs a server function that isn't there yet: see “Server functions” in README.md.",
  oldFunction: "The server function on Supabase is older than this page: put it there again (see “Server functions” in README.md).",
  popup: "Your browser blocked the new tab. Allow pop-ups for this site, then try again.",
  button: "“Mark as contacted” in Telegram doesn't work: put the telegram-webhook function on Supabase again, with Verify JWT off.",
  unknown: "Something went wrong. Try again.",
  notConfigured: "Add the Supabase address and key to .env, then build the site again.",
  crashed: "This page ran into a problem.",
  picture: "This picture can't be used. Try a PNG, JPG, SVG or WebP file under 5 MB.",
  floorFull: "This floor is full. Delete something first.",
  copy: "Your browser didn't allow copying. Select the text and copy it by hand.",
  // signing in
  wrongLogin: "Wrong email or password.",
  busy: "Too many wrong tries. Wait a minute, then try again.",
  notAdmin: "This site is only for Rately's admins.",
  wrongCode: "Wrong code. Check that the time on your phone is right, then try again.",
  wrongPassword: "The password you have now isn't right.",
  leaked: "This password is known from a data leak. Choose another one.",
  samePassword: "This is the password you have now. Type a new one.",
};

// the line for a failed request
export function lineFor(error, aborted) {
  if (aborted) return ERRORS.slow;
  if (isMissingSetup(error)) return ERRORS.database;
  // what our own functions refuse, in their words
  if (["P0001", "42501"].includes(error.code)) return error.message;
  if (/fetch|network|load failed/i.test(error.message || "") && !error.code) return ERRORS.offline;
  return ERRORS.unknown;
}
