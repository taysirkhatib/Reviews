import { useEffect, useState } from "react";
import { BRAND } from "../../../core/brand";
import { fetchSiteSettings } from "../../../core/siteSettings";
import { applyTableSettings, readTables } from "../../../core/tables";
import { useQuery } from "../lib/queryCache";

const KEY = `${BRAND.id}_tables`;
const kept = () => {
  try {
    const saved = window.localStorage.getItem(KEY);
    return saved ? readTables(JSON.parse(saved)) : null;
  } catch {
    return null;
  }
};

// WHETHER THIS SHOP HAS TABLES, and in which design (core/tables.js; super admin turns it on and off). Asked again every
// minute, so the tab comes and goes in a dashboard that stays open. The last answer is remembered on this device, so the menu
// doesn't jump. → { on, design, known }: known is false until there is an answer (the first time on a device)
export default function useTablesSetting() {
  const [last] = useState(kept);
  const { data, error } = useQuery("tables-setting", () =>
    fetchSiteSettings(10000, ["tables"]).then(({ data: saved, error: failed }) => (failed ? { data: null, error: failed } : { data: readTables(saved.tables), error: null }))
  );
  const setting = applyTableSettings(data || last); // for the menu and the exports, which read TABLES
  useEffect(() => {
    if (!data) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage blocked: asked for again next time */
    }
  }, [data]);
  return { ...setting, known: Boolean(data || last || error) };
}
