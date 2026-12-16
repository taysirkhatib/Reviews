// EVERY ERROR MESSAGE PEOPLE CAN SEE, in one place, by page. Change the wording here; the pages only pick one.
// Plain words only (no imports), so the light customer pages can load it too.

const CONNECTION = "Check the internet connection and try again.";

// The rating page (/). RATE_AR and FEEDBACK_AR below are the same lines in Arabic, for a customer who
// switched the form to AR (config/language.js): keep both in step.
export const RATE = {
  sendFailed: "Couldn't send your rating. Please try again.",
  shopBusy: "We're receiving a lot of ratings right now. Please try again a little later.",
  rateAll: "Please rate every question.",
  rateRequired: "Please rate every question not marked optional.",
  rateOne: "Please rate at least one question.",
  checkPhone: "Please check your phone number, or leave it empty.",
  notConnected: "Supabase isn't connected yet (see .env).", // only on a copy set up without .env
  // rate_limit_device shows the "You've already rated" screen; branch_closed / unknown_branch show their own
  // screens (customer/components/BranchStatus.jsx), so they need no line here
};

// The suggestions & complaints page (/#/feedback): one line for each reason the database can refuse a message
export const FEEDBACK = {
  sendFailed: "Couldn't send. Please try again.",
  offline: `Couldn't send. ${CONNECTION}`,
  rate_limit_device: "You've sent a few messages already. Please try again in an hour.",
  rate_limit_shop: "We're receiving a lot of messages right now. Please try again a little later.",
  branch_closed: "This branch isn't taking messages right now.",
  unknown_branch: "We couldn't find this branch. Check the link or QR code.",
  feedback_off: "This page isn't taking messages right now.",
  notConnected: "Supabase isn't connected yet (see .env).",
};

export const RATE_AR = {
  sendFailed: "تعذّر إرسال تقييمك. يرجى المحاولة مرة أخرى.",
  shopBusy: "نتلقّى الكثير من التقييمات الآن. يرجى المحاولة بعد قليل.",
  rateAll: "يرجى تقييم كل الأسئلة.",
  rateRequired: "يرجى تقييم كل سؤال غير مكتوب بجانبه «اختياري».",
  rateOne: "يرجى تقييم سؤال واحد على الأقل.",
  checkPhone: "يرجى التحقق من رقم هاتفك، أو اتركه فارغًا.",
  notConnected: RATE.notConnected,
};

export const FEEDBACK_AR = {
  sendFailed: "تعذّر الإرسال. يرجى المحاولة مرة أخرى.",
  offline: "تعذّر الإرسال. تحقّق من اتصال الإنترنت وحاول مرة أخرى.",
  rate_limit_device: "لقد أرسلت عدة رسائل بالفعل. يرجى المحاولة بعد ساعة.",
  rate_limit_shop: "نتلقّى الكثير من الرسائل الآن. يرجى المحاولة بعد قليل.",
  branch_closed: "هذا الفرع لا يستقبل الرسائل حاليًا.",
  unknown_branch: "لم نجد هذا الفرع. تحقّق من الرابط أو رمز QR.",
  feedback_off: "هذه الصفحة لا تستقبل الرسائل حاليًا.",
  notConnected: "Supabase isn't connected yet (see .env).",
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
  locked: "Too many wrong tries. Wait a minute, then try again.",
};

// The dashboard
export const DASHBOARD = {
  loadFailed: `Couldn't load your reviews. ${CONNECTION}`,
  updateFailed: "Couldn't update the reviews.",
  tickFailed: `Couldn't save the tick. ${CONNECTION}`,
  tickNotAllowed: "Couldn't save. Run the update-permission SQL in Supabase first.",
  monthFailed: `Couldn't load this month. ${CONNECTION}`,
  feedbackFailed: "Couldn't load the suggestions and complaints.",
  feedbackSetup:
    "Suggestions and complaints need a one-time database update: run supabase/schema.sql, then supabase/roles.sql, in Supabase's SQL Editor.",
  popupBlocked: "Your browser blocked the new tab. Allow pop-ups for this site, then try again.",
};

// Settings
export const SETTINGS = {
  loadFailed: (what, detail) => `Couldn't load ${what}: ${detail}`, // "Couldn't load the branches: …"
  downloadFailed: (detail) => `Couldn't download them: ${detail}`,
  countFailed: (detail) => `Couldn't count the reviews: ${detail}`,
  saveFailed: "Couldn't save. Please try again.",
  needsUpdate: "The database needs its one-time update first (see above).",
  adminsOnly: (what = "this") => `Only admins can change ${what}. Sign out and in again if you were just made admin.`,
  branchCodeTaken: "Another branch already uses this link name. Pick a different one.",
  branchCheck: "Check the name (1–60 characters) and the link name (2–40 letters, numbers or dashes).",
  branchAdminsOnly: "Only admins can change branches.",
  noServerFunction: "Couldn't reach the server function.",
  unknown: "Something went wrong.",
};
