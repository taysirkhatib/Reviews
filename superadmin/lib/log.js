import { usernameOf } from "../../src/core/usernames";

// THE ACTIVITY LOG'S LINES: superadmin_log() in supabase/migrations/006_superadmin_numbers.sql
export const LOG_ICONS = { signin: "user", payment: "wallet", shop: "bag", setting: "settings", branch: "pin", login: "key", data: "database", ai: "spark", alert: "send", security: "shield" };
export const whoDid = ({ role, name }) => (role === "system" ? "Automatic" : role === "owner" ? `${usernameOf(name)}, owner` : role === "branch" ? `${usernameOf(name)}, manager` : name);
