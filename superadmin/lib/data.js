// WHAT THE PAGES ASK THE DATABASE, each question with its name. They answer { data, error }; see ask.js.
// (superadmin_… in supabase/migrations/006_superadmin_numbers.sql and 007_superadmin_health.sql)
import { useAsk } from "./ask";
import { call } from "./api";
import { ZONE } from "./days";

// asks nothing while `on` is false
const useCall = (name, args = {}, on = true) => useAsk(on ? `${name}|${JSON.stringify(args)}` : "", () => call(name, args));

export const useShops = () => useCall("superadmin_shops");
export const usePayments = () => useCall("superadmin_payments");
export const useMonths = (on = true) => useCall("superadmin_months", {}, on);

// one shop
export const useShop = (shop) => useCall("superadmin_shop", { shop: shop.id });
export const useDays = (shop) => useCall("superadmin_days", { shop: shop.id });
export const useSummary = (shop, from, to, branch) => useCall("superadmin_summary", { shop: shop.id, from_day: from, to_day: to, branch: branch === "all" ? null : branch });
// how many reviews a time has (`from` null = since the first one)
export const useCount = (shop, from, to, branch = "all", on = true) =>
  useCall("superadmin_count_reviews", { shop: shop.id, from_day: from, to_day: to, branch: branch === "all" ? null : branch }, on);
export const useReports = (shop) => useCall("superadmin_ai_reports", { shop: shop.id });
export const useReport = (id) => useCall("superadmin_ai_report", { id }, Boolean(id));
export const useAlerts = (shop) => useCall("superadmin_alerts", { shop: shop.id });

// every shop
export const useCustomers = (filters, sort, skip, take, on = true) => useCall("superadmin_customers", { filters, sort, skip, take }, on);
export const useCustomer = (id) => useCall("superadmin_customer", { id });
export const useAi = () => useCall("superadmin_ai");
export const useLogDays = (filters, take) => useCall("superadmin_log_days", { filters, zone: ZONE, skip: 0, take });
export const useLog = (filters, from = null, to = null, take = 100, on = true) => useCall("superadmin_log", { filters, zone: ZONE, from_day: from, to_day: to, take }, on);

// the site itself
export const useAdmins = () => useCall("superadmin_admins");
export const useSessions = () => useCall("superadmin_sessions");
export const useBackups = () => useCall("superadmin_backups");
export const useHealth = (on = true) => useCall("superadmin_health", {}, on);
export const useDatabase = () => useCall("superadmin_database");
