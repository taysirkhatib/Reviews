import { useLayoutEffect, useRef } from "react";
import { store } from "../lib/store";
import { zoomOf } from "./zoom";

// THE SMALL DARK LABEL over a chart, or beside an icon of the folded menu
const TIP = store(null); // { x, y (as the pointer counts them), content, beside }
export const showTip = (x, y, content, beside = false) => TIP.set({ x, y, content, beside });
export const hideTip = () => TIP.get() && TIP.set(null);

export default function Tip() {
  const tip = TIP.use();
  const label = useRef(null);
  useLayoutEffect(() => {
    if (!tip) return;
    const el = label.current;
    const zoom = zoomOf(el);
    const [x, y] = [tip.x / zoom, tip.y / zoom];
    el.style.left = `${tip.beside ? x + 12 : Math.min(window.innerWidth / zoom - el.offsetWidth - 8, Math.max(8, x - el.offsetWidth / 2))}px`;
    el.style.top = `${tip.beside ? y - el.offsetHeight / 2 : Math.max(8, y - el.offsetHeight - 14)}px`;
  }, [tip]);
  return tip ? <div id="tip" ref={label}>{tip.content}</div> : null;
}

// attributes for something that shows its name beside or over it: {...tipOn("Shops")}
export const tipOn = (text, beside = false) => ({
  onPointerEnter(event) {
    if (event.pointerType === "touch") return;
    const spot = event.currentTarget.getBoundingClientRect();
    if (beside) showTip(spot.right, spot.top + spot.height / 2, <b>{text}</b>, true);
    else showTip(spot.left + spot.width / 2, spot.top, <b>{text}</b>);
  },
  onPointerLeave: hideTip,
  onClick: hideTip,
});
