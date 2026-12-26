import { useEffect, useMemo, useState } from "react";
import { itemCount, themeOf, withPicked } from "./themes";
import "./FallingLayer.css";

// THE FALLING EFFECT: a theme's items crossing the screen on top of the rating page (Settings > Effects).
// Pure CSS motion, so it stays smooth on phones. It never takes a tap, pauses while the tab is hidden, and is
// calmer (fewer items, slower, no spinning) on phones set to reduce motion.
//   theme: a key of THEMES ("off" or unknown = nothing) or a theme itself; strength: "subtle" | "normal" | "lively"
//   icons: the picture ids left on for a theme that lets you pick (null = all; see withPicked in themes.js)
//   contained: fill the nearest positioned box instead of the whole screen (the preview in Settings)

const between = ([min, max]) => min + Math.random() * (max - min);
const anyOf = (list) => list[Math.floor(Math.random() * list.length)];
const widthBucket = (width) => (width <= 600 ? 0 : width <= 1100 ? 1 : 2);

function useReducedMotion() {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setReduced(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

// the screen width, updated only when it crosses phone / tablet / computer (so turning a phone or resizing a
// window doesn't restart the scene for nothing)
function useScreenWidth(active) {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    if (!active) return undefined;
    const onResize = () =>
      setWidth((current) => (widthBucket(current) === widthBucket(window.innerWidth) ? current : window.innerWidth));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [active]);
  return width;
}

function usePageHidden() {
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const onChange = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return hidden;
}

// One scene: `count` items spread across the width, taking the theme's icons in turn, each already somewhere
// on its way (negative delays), so the screen never starts empty.
function makeItems(theme, count, reduced) {
  const { icons, dur, sway } = theme;
  const first = Math.floor(Math.random() * icons.length);
  const items = [];
  for (let i = 0; i < count; i++) {
    const icon = icons[(first + i) % icons.length];
    const fall = between(icon.dur || dur) * (reduced ? 1.6 : 1);
    const turn = icon.sd ? between(icon.sd) : 4;
    const swing = 2.6 + Math.random() * 2;
    items.push({
      left: ((i + 0.15 + Math.random() * 0.7) / count) * 94 + 3,
      size: Math.round(between(icon.size)),
      src: icon.src,
      dir: icon.dir === "rise" ? "rise" : "",
      fall,
      fallDelay: -Math.random() * fall,
      sway: reduced ? "still" : anyOf(icon.sway || sway),
      swing,
      swingDelay: -Math.random() * swing,
      spin: reduced ? "still" : icon.spin + (Math.random() < 0.5 ? " reverse" : ""),
      turn,
      turnDelay: -Math.random() * turn,
    });
  }
  // shuffle the columns, so one icon doesn't always come down the same side
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i].left, items[j].left] = [items[j].left, items[i].left];
  }
  return items;
}

export default function FallingLayer({ theme, strength = "normal", icons = null, contained = false }) {
  const reduced = useReducedMotion();
  const width = useScreenWidth(!contained);
  const hidden = usePageHidden();
  const picked = icons ? icons.join(",") : ""; // a new scene only when the picks really change
  const found = useMemo(() => withPicked(themeOf(theme), icons), [theme, picked]);
  const count = found ? itemCount(theme, strength, contained ? 390 : width, reduced) : 0;
  const items = useMemo(() => (found ? makeItems(found, count, reduced) : []), [found, count, reduced]);

  if (!items.length) return null;
  const className = ["fall-layer", contained && "contained", hidden && "paused"].filter(Boolean).join(" ");
  return (
    <div className={className} aria-hidden="true">
      {items.map((item, i) => (
        <span
          key={`${found.name}-${picked}-${count}-${reduced}-${i}`}
          className={item.dir ? "fall-col rise" : "fall-col"}
          style={{ left: `${item.left}%`, animationDuration: `${item.fall}s`, animationDelay: `${item.fallDelay}s` }}
        >
          <span
            className={`fall-sway ${item.sway}`}
            style={{ animationDuration: `${item.swing}s`, animationDelay: `${item.swingDelay}s` }}
          >
            <img
              className={`fall-spin ${item.spin}`}
              src={item.src}
              alt=""
              draggable="false"
              style={{
                width: item.size,
                height: item.size,
                left: -item.size / 2,
                top: -item.size,
                animationDuration: `${item.turn}s`,
                animationDelay: `${item.turnDelay}s`,
              }}
            />
          </span>
        </span>
      ))}
    </div>
  );
}
