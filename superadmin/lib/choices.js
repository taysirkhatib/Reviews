// THE CHOICES EVERY PAGE USES, and how a new shop starts. What a shop saves is in the shops' own site's format
// (src/core/questions.js, fields.js, effect.js, pages.js), so nothing is translated on the way.

import { cityOf } from "./days";

// ── a shop's status ──
export const STATES = { setup: "In setup", active: "Active", soon: "Due soon", late: "Late", suspended: "Suspended", deleted: "Deleted" };
export const SOON_DAYS = 7; // "due soon" from this many days before its paid time ends
export const DELETE_DAYS = 30; // a deleted shop can come back this long

// [phone code, country, time zone]
export const COUNTRIES = [
  ["961", "Lebanon", "Asia/Beirut"],
  ["971", "UAE", "Asia/Dubai"],
  ["966", "Saudi Arabia", "Asia/Riyadh"],
  ["974", "Qatar", "Asia/Qatar"],
  ["965", "Kuwait", "Asia/Kuwait"],
  ["973", "Bahrain", "Asia/Bahrain"],
  ["968", "Oman", "Asia/Muscat"],
  ["962", "Jordan", "Asia/Amman"],
  ["964", "Iraq", "Asia/Baghdad"],
  ["20", "Egypt", "Africa/Cairo"],
  ["90", "Türkiye", "Europe/Istanbul"],
  ["357", "Cyprus", "Asia/Nicosia"],
  ["33", "France", "Europe/Paris"],
  ["44", "United Kingdom", "Europe/London"],
  ["1", "United States, Canada", "America/New_York"],
];
export const COUNTRY_CHOICES = COUNTRIES.map(([code, name]) => [code, `${name} (+${code})`]);
export const zoneOf = (country) => COUNTRIES.find(([code]) => code === country)?.[2];
// the time zones of those countries, and the one that is chosen now
export const zoneChoices = (now) => [...new Set([...COUNTRIES.map(([, , zone]) => zone), now])].map((zone) => [zone, cityOf(zone)]);
// addresses the site needs for itself (the same list in scripts/new-shop.mjs)
export const RESERVED = ["www", "admin", "app", "api", "mail", "demo", "staging", "rately", "status", "help"];

// ── money ──
export const METHODS = { cash: "Cash", whish: "Whish", omt: "OMT", bank: "Bank transfer", card: "Card", other: "Other" };
export const PERIODS = { month: "Monthly", year: "Yearly" };

// ── who can do what ──
export const LEVELS = {
  full: ["Full control", "Everything, admins and exports included"],
  billing: ["Billing", "Shops and payments only"],
  view: ["View only", "Sees all but phone numbers, changes nothing"],
};
// [what, full, billing, view]: true and false show as a tick and a line
export const ADMIN_CAN = [
  ["Shops and their numbers", true, "Sees", "Sees"],
  ["Payments and prices", true, true, "Sees"],
  ["Rating pages, branches, logins", true, false, "Sees"],
  ["Phone numbers, exports", true, false, false],
  ["Clear, delete, restore", true, false, false],
  ["Admins", true, false, false],
];
// [what, owner, branch manager, custom]
export const SHOP_CAN = [
  ["Reviews, follow-up, customers", "Every branch", "Its own branch", "If switched on"],
  ["AI reports", "The month of the whole shop", "Its branch, week and month", "If switched on"],
  ["Questions, effects, reviews page", true, false, "If switched on"],
  ["Branches and QR codes", "Sees", false, false],
  ["Logins, payments, data", false, false, false],
];
export const IDLE_CHOICES = { 15: "15 minutes", 30: "30 minutes", 60: "1 hour", 480: "8 hours" };

// a customer is in one of these: the first that fits, from "unhappy" down (superadmin_customers in 006)
export const SEGMENTS = {
  new: ["New", "One visit so far"],
  returning: ["Returning", "2 to 4 visits"],
  loyal: ["Loyal", "5 visits or more"],
  unhappy: ["Unhappy", "Last review 2 stars or less"],
  lost: ["Lost", "No visit for 90 days"],
};
export const LOG_TYPES = {
  signin: "Sign-ins",
  payment: "Payments",
  shop: "Shops",
  setting: "Settings",
  branch: "Branches",
  login: "Logins",
  data: "Data",
  ai: "AI reports",
  alert: "Telegram alerts",
  security: "Admins",
};

// ── what a shop starts with ──
const question = (key, label, labelAr, short, icon, reasonsAr) => ({ key, label, labelAr, short, icon, required: true, reasons: Object.keys(reasonsAr), reasonsAr });
const SPEED = question("speed", "Speed of service", "سرعة الخدمة", "Speed", "clock", { "Waited too long": "انتظار طويل", "Order was late": "تأخر الطلب" });
const STAFF = question("staff", "Friendly staff", "لطف الموظفين", "Staff", "smile", { "Not welcoming": "غير مرحّب", "Did not listen": "لم يستمع" });
export const TYPES = {
  coffee: {
    name: "Coffee shop",
    icon: "cup",
    questions: [SPEED, STAFF, question("coffee", "Coffee quality", "جودة القهوة", "Coffee", "cup", { "Too bitter": "مُرّة جدًا", "Too weak": "خفيفة جدًا", "Not hot enough": "ليست ساخنة كفاية" })],
  },
  restaurant: {
    name: "Restaurant",
    icon: "food",
    questions: [SPEED, STAFF, question("coffee", "Food quality", "جودة الطعام", "Food", "star", { "Food was cold": "الطعام بارد", "Too salty": "مالح جدًا", "Small portion": "الكمية قليلة" })],
  },
  bakery: {
    name: "Bakery",
    icon: "cake",
    questions: [SPEED, STAFF, question("coffee", "Freshness & taste", "الطزاجة والطعم", "Freshness", "sparkle", { "Not fresh": "ليس طازجًا", "Too sweet": "حلو جدًا", "Too dry": "جاف جدًا" })],
  },
  retail: {
    name: "Retail",
    icon: "bag",
    questions: [
      { ...SPEED, label: "Checkout speed", labelAr: "سرعة الدفع", short: "Checkout" },
      { ...STAFF, label: "Helpful staff", labelAr: "تعاون الموظفين" },
      question("coffee", "Product quality", "جودة المنتجات", "Products", "bag", { "Poor quality": "جودة ضعيفة", "Out of stock": "غير متوفر", "Wrong price": "السعر غير صحيح" }),
    ],
  },
  other: {
    name: "Other",
    icon: "spark",
    questions: [SPEED, STAFF, question("coffee", "Quality", "الجودة", "Quality", "star", { "Not as expected": "ليست كما توقعت" })],
  },
};
export const TYPE_CHOICES = Object.entries(TYPES).map(([id, { name }]) => [id, name]);
// the limits and pictures of the shops' own site
export { ADDED_KEYS, LABEL_MAX, QUESTION_ICONS, REASON_MAX, REASONS_MAX, SHORT_MAX } from "../../src/core/questions";
export { CUSTOM_MAX, FIELD_LABEL_MAX } from "../../src/core/fields";
export { TEXT_MAX } from "../../src/config/pages/limits";

// the QR codes of a branch: two where guests eat in or take away, so the numbers tell them apart, one elsewhere
export const kindsFor = (type) =>
  ["coffee", "restaurant", "bakery"].includes(type)
    ? { two: true, inhouse: "In-house", takeaway: "Takeaway or delivery" }
    : { two: false, inhouse: "In the shop", takeaway: "Delivery" };

// ── a shop's look: ready colour sets (page, card, text, stars and lines, button, words on the button) ──
export const PALETTES = {
  charcoal: { name: "Charcoal & gold", page: "#0f1013", card: "#15171b", text: "#f4f4f1", stars: "#e0ae52", button: "#f2b33d", onButton: "#14161b" },
  espresso: { name: "Espresso", page: "#12100e", card: "#1a1714", text: "#efe6d6", stars: "#c2a47a", button: "#e6d8bf", onButton: "#12100e" },
  olive: { name: "Olive grove", page: "#23291c", card: "#2d3524", text: "#f3f1e4", stars: "#c9b458", button: "#dfe3b9", onButton: "#23291c" },
  sand: { name: "Warm sand", page: "#dccfb6", card: "#f7f0e2", text: "#2b2016", stars: "#a06a1e", button: "#3a281a", onButton: "#f7f0e2" },
  wine: { name: "Wine", page: "#2b0710", card: "#3a0c18", text: "#fbeee2", stars: "#e3a867", button: "#f3dcc4", onButton: "#3a0c18" },
  sea: { name: "Deep sea", page: "#0c2530", card: "#12313e", text: "#eaf4f3", stars: "#7fc6bd", button: "#d5efe9", onButton: "#0c2530" },
  blush: { name: "Blush", page: "#f0d9d4", card: "#fdf4f1", text: "#3b1f24", stars: "#b4536a", button: "#8e3249", onButton: "#fff5f2" },
};
export const FONTS = { "Courier Prime": "Typewriter", "Space Grotesk": "Modern", "Playfair Display": "Classic", Montserrat: "Clean" };

// ── how long reviews are kept (src/core/retention.js) ──
export { KEEP_CHOICES, keepLabel } from "../../src/core/retention";
