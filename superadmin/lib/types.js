// THE BUSINESS TYPES a new shop picks from: the questions it starts with, saved as its Settings > Questions (so the
// owner can reword them). The keys are the database's three question columns. "other" keeps the questions of the
// shop's folder (tenants/<shop>/questions.js).
const SPEED = { key: "speed", label: "Speed of service", labelAr: "سرعة الخدمة", short: "Speed", icon: "clock", required: true };
const STAFF = { key: "staff", label: "Friendly staff", labelAr: "لطف الموظفين", short: "Staff", icon: "smile", required: true };
const plain = (question) => ({ ...question, reasons: [], reasonsAr: {} });

// the third question, with its "What was wrong?" choices ({ English: Arabic })
const third = (label, labelAr, short, icon, choices) => ({
  key: "coffee",
  label,
  labelAr,
  short,
  icon,
  required: true,
  reasons: Object.keys(choices),
  reasonsAr: choices,
});

export const BUSINESS_TYPES = [
  {
    id: "coffee",
    name: "Coffee shop",
    questions: [
      plain(SPEED),
      plain(STAFF),
      third("Coffee quality", "جودة القهوة", "Coffee", "cup", {
        "Too bitter": "مُرّة جدًا",
        "Too weak": "خفيفة جدًا",
        "Not hot enough": "ليست ساخنة كفاية",
      }),
    ],
  },
  {
    id: "restaurant",
    name: "Restaurant",
    questions: [
      plain(SPEED),
      plain(STAFF),
      third("Food quality", "جودة الطعام", "Food", "star", {
        "Food was cold": "الطعام بارد",
        "Too salty": "مالح جدًا",
        "Small portion": "الكمية قليلة",
      }),
    ],
  },
  {
    id: "bakery",
    name: "Bakery",
    questions: [
      plain(SPEED),
      plain(STAFF),
      third("Freshness & taste", "الطزاجة والطعم", "Freshness", "sparkle", {
        "Not fresh": "ليس طازجًا",
        "Too sweet": "حلو جدًا",
        "Too dry": "جاف جدًا",
      }),
    ],
  },
  {
    id: "retail",
    name: "Retail",
    questions: [
      plain({ ...SPEED, label: "Checkout speed", labelAr: "سرعة الدفع", short: "Checkout" }),
      plain({ ...STAFF, label: "Helpful staff", labelAr: "تعاون الموظفين" }),
      third("Product quality", "جودة المنتجات", "Products", "bag", {
        "Poor quality": "جودة ضعيفة",
        "Out of stock": "غير متوفر",
        "Wrong price": "السعر غير صحيح",
      }),
    ],
  },
  { id: "other", name: "Other", questions: null },
];

export const typeOf = (id) => BUSINESS_TYPES.find((type) => type.id === id) || BUSINESS_TYPES.at(-1);
