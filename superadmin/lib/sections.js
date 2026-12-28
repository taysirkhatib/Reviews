// THE PAGES OF THIS SITE and the parts of a shop: their names, their icons, who sees them (need: see can() in me.js) and
// other words people may type in the search for what they hold.
import { can } from "./me";

// [address, name, icon, need, other words]
export const MENU = [
  [
    "Business",
    [
      ["", "Overview", "grid", "", "totals"],
      ["shops", "Shops", "bag", "", "owners"],
      ["customers", "Customers", "users", "see", "segments guests phone numbers loyal"],
      ["billing", "Billing", "wallet", "", "price late reminder"],
      ["ai", "AI use", "spark", "see", "openai cost"],
    ],
  ],
  [
    "Platform",
    [
      ["health", "System health", "pulse", "see", "monitor status errors failures jobs openai telegram"],
      ["database", "Database & storage", "database", "see", "backup restore tables space size"],
      ["activity", "Activity log", "list", "see", "audit history changes"],
      ["admins", "Admins", "shield", "see", "roles team security"],
    ],
  ],
];
const MORE = [
  ["billing/payments", "Payments", "wallet", "", "income revenue money receipt"],
  ["new", "New shop", "plus", "full", ""],
  ["admins/sessions", "Sessions", "shield", "see", "devices sign out idle"],
  ["account", "Your account", "user", "", "password backup codes 2-step phone"],
];
export const pagesFor = () => [...MENU.flatMap(([, rows]) => rows), ...MORE].filter(([, , , need]) => can(need));

export const SECTIONS = {
  overview: ["Overview", "", ""],
  summary: ["Summary", "", ""],
  calendar: ["Calendar", "", ""],
  reports: ["AI reports", "see", ""],
  look: ["Look", "see", "colours dark light logo font dashboard"],
  words: ["Words", "see", "text discounts thank you arabic button"],
  questions: ["Questions", "see", "boxes ask"],
  effects: ["Effects", "see", "falling pictures lines snow"],
  reviews: ["Reviews page", "see", "public link qr"],
  branches: ["Branches", "see", "qr codes inhouse takeaway"],
  tables: ["Tables", "see", "qr codes floor live lamps plan"],
  logins: ["Logins", "see", "password username manager owner custom role pages"],
  billing: ["Billing", "", "price payments"],
  details: ["Details", "see", "suspend delete country phone notes"],
  alerts: ["Alerts and AI", "see", "telegram ai send message customers whatsapp"],
  data: ["Data", "see", "export clear keep backup restore"],
};
export const sectionsFor = () => Object.keys(SECTIONS).filter((id) => can(SECTIONS[id][1]));
// the panel of a shop: [group, [[name, icon, the parts it holds], …]]
const PANEL = [
  [
    "",
    [
      ["Overview", "grid", ["overview"]],
      ["Reviews", "star", ["summary", "calendar", "reports"]],
    ],
  ],
  [
    "Rating page",
    [
      ["Look and words", "palette", ["look", "words"]],
      ["Questions", "list", ["questions"]],
      ["Effects", "snow", ["effects"]],
      ["Reviews page", "chat", ["reviews"]],
    ],
  ],
  [
    "Shop",
    [
      ["Branches", "store", ["branches"]],
      ["Tables", "table", ["tables"]],
      ["Logins", "key", ["logins"]],
      ["Billing", "wallet", ["billing"]],
      ["Alerts and AI", "bell", ["alerts"]],
      ["Settings", "settings", ["details", "data"]],
    ],
  ],
];
const seen = (ids) => ids.filter((id) => can(SECTIONS[id][1]));
export const panelFor = () => PANEL.map(([group, rows]) => [group, rows.map(([name, icon, ids]) => [name, icon, seen(ids)]).filter(([, , ids]) => ids.length)]).filter(([, rows]) => rows.length);
// the row of the panel that holds a part
export const rowOf = (section) => panelFor().flatMap(([, rows]) => rows).find(([, , ids]) => ids.includes(section));
