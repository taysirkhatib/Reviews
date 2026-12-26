// THE ACTIVITY LOG'S LINES: superadmin_log() in supabase/migrations/006_superadmin_numbers.sql
export const LOG_ICONS = { signin: "user", payment: "wallet", shop: "bag", setting: "settings", branch: "pin", login: "key", data: "database", ai: "spark", alert: "send", security: "shield" };
export const whoDid = (entry) => (entry.role === "system" ? "Automatic" : entry.role === "owner" ? `${entry.name}, owner` : entry.role === "branch" ? `${entry.name}, manager` : entry.name);
