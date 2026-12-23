// EVERY ERROR MESSAGE PEOPLE CAN SEE, in one place, by page. Change the wording here; the pages only pick one.
// Plain words only (no imports), so the light customer pages can load it too.

const CONNECTION = "Check the internet connection and try again.";

// The rating page (/). RATE_AR below is the same lines in Arabic, for a customer who
// switched the form to AR (tenants/<shop>/language.js): keep them in step.
export const RATE = {
  sendFailed: "Couldn't send your rating. Please try again.",
  shopBusy: "We're receiving a lot of ratings right now. Please try again a little later.",
  rateAll: "Please rate every question.",
  rateRequired: "Please rate every question not marked optional.",
  rateOne: "Please rate at least one question.",
  checkPhone: "Please check your phone number, or leave it empty.",
  checkPhoneRequired: "Please check your phone number.",
  // a box made required in Settings > Questions (core/fields.js) and left empty; gets the box's wording
  fillBox: (box) => `Please fill in “${box}”.`,
  notConnected: "Supabase isn't connected yet (see .env).", // only on a copy set up without .env
  // rate_limit_device shows the "You've already rated" screen; branch_closed / unknown_branch / shop_paused show
  // their own screens (customer/components/Unavailable.jsx), so they need no line here
};

export const RATE_AR = {
  sendFailed: "تعذّر إرسال تقييمك. يرجى المحاولة مرة أخرى.",
  shopBusy: "نتلقّى الكثير من التقييمات الآن. يرجى المحاولة بعد قليل.",
  rateAll: "يرجى تقييم كل الأسئلة.",
  rateRequired: "يرجى تقييم كل سؤال غير مكتوب بجانبه «اختياري».",
  rateOne: "يرجى تقييم سؤال واحد على الأقل.",
  checkPhone: "يرجى التحقق من رقم هاتفك، أو اتركه فارغًا.",
  checkPhoneRequired: "يرجى التحقق من رقم هاتفك.",
  fillBox: (box) => `يرجى تعبئة «${box}».`,
  notConnected: RATE.notConnected,
};

// The reviews page (/#/reviews)
export const REVIEWS_PAGE = {
  loadFailed: `Couldn't load the reviews. ${CONNECTION}`,
};

// Sign-in (/#/login). Every wrong email / password / unconfirmed account reads the same (wrong), so the page
// never tells a stranger whether an email has an account.
export const LOGIN = {
  wrong: "Wrong email or password.",
  triesLeft: (left) => `Wrong email or password. ${left} ${left === 1 ? "try" : "tries"} left before a 1-minute wait.`,
  offline: `Couldn't connect. ${CONNECTION}`,
  // from the sign-in hook in supabase/roles.sql; it only runs after a correct password, so it leaks nothing
  noRole: "This account has no access yet. Ask the administrator to give it a role.",
  paused: "This shop is paused. Please contact Rately.", // the sign-in hook's words too
  codeWrong: "Wrong code. Check that the time on your phone is right, then try again.",
  locked: "Too many wrong tries. Wait a minute, then try again.",
};

// The dashboard
export const DASHBOARD = {
  loadFailed: `Couldn't load your reviews. ${CONNECTION}`,
  updateFailed: "Couldn't update the reviews.",
  tickFailed: `Couldn't save the tick. ${CONNECTION}`,
  tickNotAllowed: "Couldn't save. Run the update-permission SQL in Supabase first.",
  monthFailed: `Couldn't load this month. ${CONNECTION}`,
  commentsFailed: `Couldn't load this day's comments. ${CONNECTION}`,
  popupBlocked: "Your browser blocked the new tab. Allow pop-ups for this site, then try again.",
  exportFailed: `Couldn't load the reviews to export. ${CONNECTION}`,
  needsSql: "The dashboard needs a one-time database update: run supabase/dashboard.sql in Supabase > SQL Editor (see the README), then reload this page.",
};

// Settings
export const SETTINGS = {
  loadFailed: (what, detail) => `Couldn't load ${what}: ${detail}`, // "Couldn't load the branches: …"
  downloadFailed: (detail) => `Couldn't download them: ${detail}`,
  countFailed: (detail) => `Couldn't count the reviews: ${detail}`,
  saveFailed: "Couldn't save. Please try again.",
  needsUpdate: "The database needs its one-time update first (see above).",
  adminsOnly: (what = "this") => `Only the super admin can change ${what}.`,
  branchCodeTaken: "Another branch already uses this link name. Pick a different one.",
  branchCheck: "Check the name (1–60 characters) and the link name (2–40 letters, numbers or dashes).",
  branchAdminsOnly: "Only the super admin can change branches.",
  noServerFunction: "Couldn't reach the server function.",
  unknown: "Something went wrong.",
};
