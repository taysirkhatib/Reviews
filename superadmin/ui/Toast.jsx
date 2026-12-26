import { useEffect, useState } from "react";
import { store } from "../lib/store";

// THE SHORT NOTE at the bottom after something was done: toast("Saved")
const NOTE = store({ text: "", n: 0 });
export const toast = (text) => NOTE.set({ text, n: NOTE.get().n + 1 });

const shownFor = (text) => Math.max(3200, text.length * 65); // ms, a longer note stays longer
export default function Toast() {
  const { text, n } = NOTE.use();
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!n) return undefined;
    setOn(true);
    const timer = setTimeout(() => setOn(false), shownFor(text));
    return () => clearTimeout(timer);
  }, [n, text]);
  return (
    <div id="toast" role="status" className={on ? "on" : ""}>
      {text}
    </div>
  );
}
