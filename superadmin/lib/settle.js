// FOR LISTS THE DATABASE FILTERS: it isn't asked at every letter, and the list before stays until the next one is there
import { useEffect, useRef, useState } from "react";

// what was typed, once they stop for a moment
export function useSettled(value, ms = 300) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}
export function useLast(value) {
  const last = useRef(value);
  if (value !== undefined) last.current = value;
  return last.current;
}
