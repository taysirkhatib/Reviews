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
  wrong: "Wrong username or password.",
  triesLeft: (left) => `Wrong username or password. ${left} ${left === 1 ? "try" : "tries"} left before a 1-minute wait.`,
  offline: `Couldn't connect. ${CONNECTION}`,
  // the sign-in hook's words (supabase/migrations/001_shops.sql); it only runs after a correct password, so it leaks nothing
  noRole: "This account has no access. Please contact Rately.",
  paused: "This shop is paused. Please contact Rately.",
  locked: "Too many wrong tries. Wait a minute, then try again.",
};

// The dashboard
export const DASHBOARD = {
  loadFailed: `Couldn't load your reviews. ${CONNECTION}`,
  updateFailed: "Couldn't update the reviews.",
  tickFailed: `Couldn't save the tick. ${CONNECTION}`,
  tickNotAllowed: "Couldn't save the tick. Reload the page and try again.",
  monthFailed: `Couldn't load this month. ${CONNECTION}`,
  commentsFailed: `Couldn't load this day's comments. ${CONNECTION}`,
  popupBlocked: "Your browser blocked the new tab. Allow pop-ups for this site, then try again.",
  exportFailed: `Couldn't load the reviews to export. ${CONNECTION}`,
  reportsFailed: `Couldn't load the reports. ${CONNECTION}`,
  reportFailed: `Couldn't load this report. ${CONNECTION}`,
  notReady: "This dashboard isn't set up yet. Please contact Rately.", // supabase/dashboard.sql hasn't been run
  tablesFailed: `Couldn't load the tables. ${CONNECTION}`,
  tablesNotReady: "Tables isn't set up yet. Please contact Rately.", // supabase/migrations/008_tables.sql hasn't been run
  floorNotSaved: `Couldn't save the tables. ${CONNECTION}`,
  floorFull: "This floor is full. Delete something first.",
  cardsFailed: "Couldn't make the QR cards. Please try again.",
};

// Settings
export const SETTINGS = {
  loadFailed: (what, detail) => `Couldn't load ${what}: ${detail}`, // "Couldn't load the branches: …"
  saveFailed: "Couldn't save. Please try again.",
  notReady: "This part isn't set up yet. Please contact Rately.",
  notAllowed: (what = "this") => `This account can't change ${what}. Please contact Rately.`,
};
