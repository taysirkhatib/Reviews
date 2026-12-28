// THE PAGES OF A CUSTOM LOGIN: super admin (a shop > Logins) switches on the ones it opens, kept in the account's app_metadata
// { role: "custom", title: "Cashier", pages: ["reviews", …], shop_id, branch_id (none = every branch) }. The database refuses the
// data of the others: can_open() in supabase/dashboard.sql. In step with PAGES in supabase/functions/admin-accounts/index.ts.
//   [group, [key, name]…]   the keys of TAB_ROUTES and SETTINGS_ROUTES (core/routes.js)
export const LOGIN_PAGES = [
  [
    "Dashboard",
    [
      ["overview", "Overview"],
      ["tables", "Tables"],
      ["reviews", "Reviews"],
      ["followup", "Follow-up"],
      ["customers", "Customers"],
      ["calendar", "Calendar"],
      ["branches", "Branches"],
      ["ai", "AI reports"],
    ],
  ],
  [
    "Settings",
    [
      ["questions", "Questions"],
      ["effects", "Effects"],
      ["reviews-page", "Reviews page"],
    ],
  ],
];
export const TITLE_MAX = 30;
