import { useCallback, useState } from "react";
import { BRAND } from "../../../config/brand";

const KEY = `${BRAND.id}_dash_branch`;

// The branch picked in the dashboard's branch filter ("all" or a branch id), remembered on this device.
export default function useBranchChoice() {
  const [value, setValue] = useState(() => {
    try {
      return window.localStorage.getItem(KEY) || "all";
    } catch {
      return "all";
    }
  });
  const choose = useCallback((next) => {
    setValue(next);
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      /* storage blocked: remembered until the page closes */
    }
  }, []);
  return [value, choose];
}
