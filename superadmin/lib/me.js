// WHO IS SIGNED IN: superadmin_me() of the database: { id, name, email, level, idle, codes, password_at, phone_at,
// signed_in_at, by_code }. The levels only hide what an admin can't use: the database refuses it anyway.
import { store } from "./store";

export const ME = store(null);
export const useMe = ME.use;

// what a part needs: "full" (change shops), "money" (payments and prices), "see" (more than the money), or nothing
const WHO = { full: ["full"], money: ["full", "billing"], see: ["full", "view"] };
export const can = (need) => !need || WHO[need].includes(ME.get()?.level);
