// TABLES: a QR code on every table, and the shop's own floor in its dashboard, live (dashboard > Tables). Whether a shop has
// it, and in which of the four designs, is chosen in super admin (a shop > Tables) and saved in site_settings as "tables":
// { on, design }. The floor of each branch is drawn there, or by the owner and the branch's manager (core/floors.js, src/floor/).
//
// TABLES is one shared object that applyTableSettings() refills in place, so read it while rendering.
export const DESIGNS = [
  ["plan", "Plan"],
  ["model", "Model"],
  ["lamps", "Lamps"],
  ["cafe", "Café lamps"],
];

// The saved choice made safe; nothing saved = off.
export function readTables(saved) {
  return {
    on: saved?.on === true,
    design: DESIGNS.some(([key]) => key === saved?.design) ? saved.design : "plan",
  };
}

export const TABLES = readTables(null);
export const applyTableSettings = (saved) => Object.assign(TABLES, readTables(saved));
