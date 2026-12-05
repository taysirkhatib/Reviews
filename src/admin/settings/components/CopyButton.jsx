import { useEffect, useState } from "react";
import Icon from "../../../ui/Icon";
import { copyText } from "../lib/helpers";

// COPY → "COPIED ✓" for a moment.
export default function CopyButton({ text, label = "COPY", className = "tbtn with-icon" }) {
  const [state, setState] = useState(""); // "" | "copied" | "failed"

  useEffect(() => {
    if (!state) return undefined;
    const timer = setTimeout(() => setState(""), 1800);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <button
      type="button"
      className={state === "copied" ? `${className} copied` : className}
      onClick={async () => setState((await copyText(text)) ? "copied" : "failed")}
    >
      <Icon name={state === "copied" ? "check" : "copy"} size={15} />
      {state === "copied" ? "COPIED" : state === "failed" ? "SELECT & COPY" : label}
    </button>
  );
}
