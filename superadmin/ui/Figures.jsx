import { useEffect, useRef, useState } from "react";
import { sum } from "../lib/text";
import { curve } from "../lib/curve";
import Icon from "./Icon";
import { Meter, ShopLogo } from "./Parts";

// THE NUMBERS ON TOP OF A PAGE, each in its own box with a small picture of it. They count up once, the first time the
// page is opened (id = the page).
//   cells  { name, value, note, icon, vis, main (the dark one that stands out), href, onClick, pressed, className, part }
const counted = new Set();

export function Figures({ id, cells, className = "", label }) {
  const [counting] = useState(() => !counted.has(id) && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => void counted.add(id), [id]);
  return (
    <div className={`figs ${className}`.trim()} style={{ "--n": cells.length }} role={label ? "group" : undefined} aria-label={label}>
      {cells.map((cell) => {
        const inner = (
          <>
            <span className="f-name">
              {cell.icon && <Icon name={cell.icon} size={17} />}
              {cell.name}
            </span>
            <Figure value={cell.value} counting={counting} />
            {cell.vis}
            <small>{cell.note}</small>
            {cell.part !== undefined && <Meter part={cell.part} />}
          </>
        );
        const cls = [cell.main && "main", cell.className].filter(Boolean).join(" ") || undefined;
        if (cell.href) return <a key={cell.name} href={cell.href} className={cls} onClick={cell.onClick}>{inner}</a>;
        if (cell.onClick) return <button key={cell.name} type="button" className={cls} aria-pressed={cell.pressed} onClick={cell.onClick}>{inner}</button>;
        return <div key={cell.name} className={cls}>{inner}</div>;
      })}
    </div>
  );
}

// the boxes while their numbers load
export const FigureShapes = ({ count = 4 }) => (
  <div className="figs" style={{ "--n": count }} aria-busy="true" aria-label="Loading">
    {Array.from({ length: count }, (_, i) => (
      <div key={i}>
        <p className="sk" />
        <p className="sk" />
        <p className="sk" />
      </div>
    ))}
  </div>
);

// a big number, its "$" or "MB" smaller than the digits; anything else is shown as words
export function Figure({ value, counting = false }) {
  const [, money, digits, unit] = String(value).match(/^(\$?)([\d.,]+)( (?:KB|MB|GB|ms)|%)?$/) || [];
  if (!digits) return <b className="word">{value}</b>;
  return (
    <b>
      {money && <i>$</i>}
      {counting ? <CountUp text={digits} /> : digits}
      {unit && <i>{unit}</i>}
    </b>
  );
}

const LONG = 1100; // ms
function CountUp({ text }) {
  const [shown, setShown] = useState("0");
  const done = useRef(false); // a number that changes later is simply shown
  useEffect(() => {
    if (done.current) return void setShown(text);
    const end = Number(text.replaceAll(",", ""));
    const digits = (text.split(".")[1] || "").length;
    const begun = performance.now();
    let frame;
    const step = (now) => {
      const part = Math.min(1, Math.max(0, now - begun) / LONG);
      setShown(part === 1 ? text : (end * (1 - (1 - part) ** 4)).toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: digits }));
      if (part < 1) frame = requestAnimationFrame(step);
      else done.current = true;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [text]);
  return shown;
}

// ── the small pictures ──
export function VisLine({ values }) {
  const [low, top] = [Math.min(...values) * 0.75, Math.max(...values)]; // not from the lowest value, so a small change stays small
  const d = curve(values.map((v, i) => [(i / (values.length - 1)) * 100, 31 - ((v - low) / (top - low || 1)) * 27]));
  return (
    <svg className="vis v-line" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true">
      <path className="area" d={`${d}V36H0Z`} />
      <path className="line" d={d} />
    </svg>
  );
}
// up to 12 bars: more values than that are added up in groups
export function VisBars({ values }) {
  const size = Math.ceil(values.length / 12) || 1;
  const list = Array.from({ length: Math.ceil(values.length / size) }, (_, i) => sum(values.slice(i * size, (i + 1) * size)));
  const top = Math.max(...list, 1);
  return (
    <span className="vis v-bars" aria-hidden="true">
      {list.map((v, i) => (
        <i key={i} style={{ height: `${Math.max(4, (v / top) * 100)}%` }} />
      ))}
    </span>
  );
}
// a part of a whole, 0 to 1
export const VisRing = ({ part }) => (
  <svg className="vis v-ring" viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="20" r="16" />
    <circle cx="20" cy="20" r="16" pathLength="100" strokeDasharray={`${Math.max(1.5, Math.min(100, part * 100))} 100`} />
  </svg>
);
// one dot for each, in the colour of where it stands: "active", "setup" or "off"
export function VisDots({ states }) {
  if (states.length > 36) return <VisRing part={states.filter((state) => state === "active").length / states.length} />;
  return (
    <span className="vis v-dots" style={{ "--rows": Math.min(3, Math.ceil(states.length / 4)) }} aria-hidden="true">
      {states.map((state, i) => (
        <i key={i} className={state} />
      ))}
    </span>
  );
}
export const VisLogos = ({ shops }) =>
  shops.length > 0 && (
    <span className="vis v-logos">
      {shops.slice(0, 4).map((shop) => (
        <ShopLogo key={shop.id} shop={shop} size={28} />
      ))}
    </span>
  );
