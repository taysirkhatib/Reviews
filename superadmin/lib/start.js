// A SHOP'S SETTINGS READY FOR ITS PAGES: what was saved, and what its folder says where nothing was (tenants/<shop>/, or
// tenants/_template/ for a shop without one), read with the same code as the shop's own site.
import { mergeFields } from "../../src/core/fields";
import { readEffect } from "../../src/core/effect";
import { COLOURS, guestLook, readLook, sceneOn, sideOf } from "../../src/core/look";
import { readOrderTypes } from "../../src/core/orderTypes";
import { readReviewsPage } from "../../src/core/pages";
import { mergeQuestions } from "../../src/core/questions";
import { readKeep } from "../../src/core/retention";
import { readTables } from "../../src/core/tables";
import { readWords } from "../../src/core/words";
import { TYPES } from "./choices";

const files = import.meta.glob("../../tenants/*/{look,language,questions,fields,reviewsPage,orderTypes,effect,figures}.js", { eager: true });
const palettes = import.meta.glob("../../tenants/*/palette.css", { eager: true, query: "?raw", import: "default" });
const hasFolder = (slug) => `../../tenants/${slug}/questions.js` in files;
const file = (slug, name) => files[`../../tenants/${slug}/${name}.js`] || files[`../../tenants/_template/${name}.js`];

export const readShopLook = (slug, saved) => readLook(saved, file(slug, "look").LOOK);
// the design of a shop whose rating page is made in its own folder, or null
export const ownDesign = (slug) => (hasFolder(slug) ? file(slug, "look").LOOK : null);
// the paper colours (--light-…) of a folder's palette.css, { panel: "#fffaf2", … }; null without a folder, or when the look in super
// admin has other colours than the folder's
export function paperOf(slug, look) {
  const own = ownDesign(slug);
  if (!own || COLOURS.some((part) => look[part].toLowerCase() !== own[part].toLowerCase())) return null;
  return Object.fromEntries([...palettes[`../../tenants/${slug}/palette.css`].matchAll(/--light-([\w-]+):\s*([^;]+);/g)].map(([, name, colour]) => [name, colour]));
}
// the logos that are files of a folder (look.js), not uploaded here
export const folderLogos = new Set(Object.values(files).map((made) => made.LOOK?.logo).filter(Boolean));
// the wall, card and pictures of a design made in its own folder, on the side its `look` shows, or null
export const sceneOf = (slug, look) => sceneOn(file(slug, "figures").SCENE, file(slug, "look").LOOK, sideOf(guestLook(look, ownDesign(slug))));
export const readShopKinds = (slug, saved) => readOrderTypes(saved, file(slug, "orderTypes").ORDER_TYPES);
export const readShopWords = (slug, saved) => readWords(saved, file(slug, "language").WORDS);
export const readShopFields = (slug, saved) => mergeFields(saved, file(slug, "fields").BOXES);
export const readShopPage = (slug, saved) => readReviewsPage(saved, file(slug, "reviewsPage").REVIEWS_PAGE_DEFAULTS);

// "Original wording": the questions of its folder, or the ones its business starts with
export const originalQuestions = (shop) => mergeQuestions(null, hasFolder(shop.slug) ? file(shop.slug, "questions").QUESTIONS : (TYPES[shop.type] || TYPES.other).questions);

export const readSettings = (slug, saved = {}) => ({
  look: readShopLook(slug, saved.look),
  words: readShopWords(slug, saved.words),
  questions: mergeQuestions(saved.questions, file(slug, "questions").QUESTIONS),
  fields: readShopFields(slug, saved.fields),
  figures: file(slug, "figures").FIGURES, // (from the folder only, never saved)
  effect: readEffect(saved.effect),
  reviews_page: readShopPage(slug, saved.reviews_page),
  order_types: readShopKinds(slug, saved.order_types),
  tables: readTables(saved.tables),
  months: readKeep(saved.retention),
});

// the shop's own falling themes (its effect.js), "brand" and "brand2", of which some pictures can be left out; {} = none
const own = new Map();
export function ownEffects(slug) {
  const { EFFECT, EFFECT_2 } = file(slug, "effect");
  if (!own.has(slug)) own.set(slug, { ...(EFFECT && { brand: { ...EFFECT, pick: true } }), ...(EFFECT_2 && { brand2: { ...EFFECT_2, pick: true } }) });
  return own.get(slug);
}
