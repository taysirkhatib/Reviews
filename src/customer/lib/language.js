import { useState } from "react";
import { DEFAULT_LANGUAGE, LANGUAGES, WORDS } from "@shop/language";

// The customer's language (tenants/<shop>/language.js). Every page opens in DEFAULT_LANGUAGE (English); a tap on
// AR switches that page until it is closed or reloaded. Nothing is remembered on the phone.
// → { lang, setLang, words, dir, isArabic }
export function useLanguage() {
  const [lang, setLang] = useState(DEFAULT_LANGUAGE);
  const info = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  return { lang, setLang, words: WORDS[lang] || WORDS.en, dir: info.dir, isArabic: lang === "ar" };
}

// The attributes for the part of a page that changes language.
export const langProps = (lang) => ({ lang, dir: lang === "ar" ? "rtl" : "ltr" });

// A question's wording in the chosen language (the English when no Arabic is written for it).
export const questionLabel = (question, lang) => (lang === "ar" && question.labelAr) || question.label;
