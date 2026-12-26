import { useEffect, useRef } from "react";

// A small window over the page: `close` is called on a click beside it, or on Escape. Answers the ref for its box.
export function useOutside(open, close) {
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => event.target instanceof Node && !box.current?.contains(event.target) && close();
    const key = (event) => event.key === "Escape" && close();
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  });
  return box;
}
