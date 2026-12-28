// MESSAGES TO A SHOP'S OWNER, in English or Arabic. They open in WhatsApp ready to send; nothing is sent from here.
import { METHODS } from "./choices";
import { at, show } from "./days";
import { amountDue, branchCount, openBranches, perWhat, ROOT, signInUrl, stateOf, timesDue } from "./shops";
import { num, plural, usd } from "./text";

const METHODS_AR = { cash: "نقدًا", whish: "Whish", omt: "OMT", bank: "تحويل مصرفي", card: "بطاقة", other: "طريقة أخرى" };
const countAr = (n, [one, two, few, many]) => (n === 1 ? one : n === 2 ? two : `${num(n)} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`);
const dayAr = (shop, day) => at(day).toLocaleDateString(`${["961", "962", "964"].includes(shop.country) ? "ar-LB" : "ar-AE"}-u-nu-latn`, { day: "numeric", month: "long", year: "numeric" });

export const MESSAGES = {
  reminder(shop, lang) {
    const late = stateOf(shop) === "late" || shop.status === "suspended";
    const times = late ? timesDue(shop) : 1;
    const total = usd(amountDue(shop) * times);
    if (lang === "ar") {
      const next = shop.period === "year" ? "السنة القادمة" : "الشهر القادم";
      const due = !shop.until
        ? `المبلغ المستحق عن ${shop.name} هو ${total}`
        : late
          ? `انتهى اشتراك ${shop.name} في ${dayAr(shop, shop.until)}. المبلغ المستحق ${total}`
          : `اشتراك ${shop.name} مدفوع حتى ${dayAr(shop, shop.until)}. قيمة ${next} ${total}`;
      return `مرحبًا ${shop.owner}، معك Rately.\n\n${due} (${countAr(openBranches(shop), ["فرع واحد", "فرعان", "فروع", "فرعًا"])} × ${usd(shop.price)}).\n\nشكرًا لك!`;
    }
    const due = !shop.until
      ? `The open amount for ${shop.name} is ${total}`
      : late
        ? `${shop.name} was paid until ${show(shop.until)}. The open amount is ${total}`
        : `${shop.name} is paid until ${show(shop.until)}. The next ${perWhat(shop)} is ${total}`;
    return `Hello ${shop.owner}, this is Rately.\n\n${due} (${branchCount(openBranches(shop))} × ${usd(shop.price)}${times > 1 ? `, ${plural(times, perWhat(shop))}` : ""}).\n\nThank you!`;
  },
  receipt: (shop, lang, payment) =>
    lang === "ar"
      ? `مرحبًا ${shop.owner}، شكرًا لك!\n\nاستلمنا ${usd(payment.amount)} عن ${shop.name} بتاريخ ${dayAr(shop, payment.on)} (${METHODS_AR[payment.method]}).\n\nالاشتراك مدفوع حتى ${dayAr(shop, payment.until)}.\n\nRately`
      : `Hello ${shop.owner}, thank you!\n\nWe received ${usd(payment.amount)} for ${shop.name} on ${show(payment.on)} (${METHODS[payment.method]}).\n\nYou are paid until ${show(payment.until)}.\n\nRately`,
  // managers: [{ branch, username, password }], when the owner passes theirs on
  login(shop, lang, username, password, managers = []) {
    const ar = lang === "ar";
    const text = ar
      ? `${shop.name} على Rately\n\nالدخول: ${signInUrl(shop)}\nاسم المستخدم: ${username}\nكلمة المرور: ${password}`
      : `${shop.name} on Rately\n\nSign in: ${signInUrl(shop)}\nUsername: ${username}\nPassword: ${password}`;
    const theirs = managers.map((m) => (ar ? `مدير ${m.branch}\nاسم المستخدم: ${m.username}\nكلمة المرور: ${m.password}` : `Manager of ${m.branch}\nUsername: ${m.username}\nPassword: ${m.password}`));
    return [text, ...theirs].join("\n\n");
  },
  checkin: (shop, lang) =>
    lang === "ar"
      ? `مرحبًا ${shop.owner}، معك Rately.\n\nحصل ${shop.name} على ${countAr(shop.n30, ["تقييم واحد", "تقييمين", "تقييمات", "تقييمًا"])} في آخر 30 يومًا. يمكنك قراءتها هنا: ${signInUrl(shop)}\n\nنحن هنا إذا احتجت إلى مساعدة في الدخول.`
      : `Hello ${shop.owner}, this is Rately.\n\n${shop.name} got ${plural(shop.n30, "review")} in the last 30 days. You can read them here: ${signInUrl(shop)}\n\nWe're here if you need help signing in.`,
};
export const adminMessage = (email, password) =>
  `Rately super admin\n\nSign in: https://admin.${ROOT}\nEmail: ${email}\nPassword: ${password}\n\nIt asks for a codes app on your phone the first time.`;

// the number as WhatsApp wants it: digits only, with the country's code and without the 0 people dial at home
export function whatsappNumber(shop) {
  const typed = (shop?.phone || "").trim();
  const digits = typed.replace(/\D/g, "");
  if (!digits) return "";
  if (/^(\+|00)/.test(typed)) return digits.replace(/^00/, "");
  return shop.country + digits.replace(/^0+/, "");
}
export const whatsappLink = (number, text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
export const phoneText = (shop) => (/^(\+|00)/.test(shop.phone || "") ? shop.phone : shop.phone ? `+${shop.country} ${shop.phone}` : "");
