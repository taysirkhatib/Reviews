// BOXES: the four boxes under the rating questions, in the order shown: "What was your order?", "Tell us
// more", the name and the phone number. This is how a new company starts.
//
// Admins can change them in the website (Settings > Questions): reword them, make them required, delete
// (hide) them, and add up to 6 boxes of their own. That is saved in the database and wins over what is
// written here.
//
//   key       which box it is. Don't change it: each one saves in its own database column
//             (order_details, comment, contact_name, contact_phone).
//   label     the box's wording, shown inside it.
//   labelAr   the same in Arabic, shown when a customer switches the form to AR (config/language.js).
//             "" shows the English there too.
//   icon      the small icon in the box (names in src/ui/Icon.jsx).
//   required  true = the form won't send until it is filled in. The name and phone say "(optional)" when
//             they aren't required.
//   shown     false = the box starts hidden (deleted); Settings > Questions can bring it back (RESTORE).
//
// The name and phone show once the last question is rated. The phone box takes numbers only.

export const BOXES = [
  { key: "order", label: "What was your order?", labelAr: "ماذا كان طلبك؟", icon: "bag", required: false, shown: true },
  { key: "comment", label: "Tell us more", labelAr: "أخبرنا المزيد", icon: "chat", required: false, shown: true },
  { key: "name", label: "Your name", labelAr: "اسمك", icon: "user", required: false, shown: true },
  { key: "phone", label: "Phone / WhatsApp", labelAr: "الهاتف / واتساب", icon: "phone", required: false, shown: true },
];
