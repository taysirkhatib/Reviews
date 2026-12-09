import { useEffect, useMemo, useState } from "react";
import { getReviews } from "../../../core/reviews";
import { previousRange } from "../lib/stats";

// THE PERIOD BEFORE: the reviews of the same length of time just before `range` (for "▲ 12% vs the 30 days
// before"), or null while loading, for "All time", or if it couldn't load. Loaded once per range and branch.
export default function usePreviousPeriod(range, branchId = null) {
  const previous = useMemo(() => previousRange(range), [range]);
  const key = previous ? `${previous.from.toISOString()}|${previous.to.toISOString()}|${branchId || ""}` : "";
  const [loaded, setLoaded] = useState({ key: "", rows: null });

  useEffect(() => {
    if (!previous) return undefined;
    let active = true;
    getReviews(previous.from.toISOString(), previous.to.toISOString(), branchId).then(({ data, error }) => {
      if (active) setLoaded({ key, rows: error ? null : data || [] });
    });
    return () => {
      active = false;
    };
  }, [key]); // the key changes exactly when the period or branch does

  return previous && loaded.key === key ? loaded.rows : null;
}
