import { useEffect, useState } from "react";

// The value, once it has stopped changing for `ms` (typing in a search box asks the database once, not per key).
export default function useDebounced(value, ms = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}
