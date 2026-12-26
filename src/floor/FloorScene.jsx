import { useLayoutEffect, useMemo, useRef } from "react";
import { titleOf, tablesOf } from "./floor";
import { FACE, drawFloor } from "./scene";
import "./scene.css";

// THE FLOOR ON THE PAGE, for the shops' dashboard and super admin's preview. FloorFrame is the box around it, in the light of
// the room; everything in it (children after the drawing) takes the room's colours.
//   side   "dark" | "light": the theme around it; light: "day" | "sunset" | "night", for the two designs with lamps
export const hasLight = (design) => design === "lamps" || design === "cafe";

export function FloorFrame({ design, side, light, className = "", drawing, children }) {
  const frame = useRef(null);
  const shown = useRef(light);
  // a new light comes softly; the colours don't fade at any other time
  useLayoutEffect(() => {
    if (shown.current === light) return undefined;
    shown.current = light;
    const box = frame.current;
    box.classList.add("turning");
    void box.offsetWidth;
    box.dataset.light = light;
    const timer = setTimeout(() => box.classList.remove("turning"), 1500);
    return () => clearTimeout(timer);
  }, [light]);
  return (
    <section ref={frame} className={`tbl-floor ${design} ${className}`.trim()} data-side={side} data-light={shown.current} aria-label="The floor">
      <div className="fit">
        <div className="hold">{drawing}</div>
      </div>
      {children}
    </section>
  );
}

// The drawing. It is made once for a floor; what the tables show (states: liveStates() or weekStates() in floor.js) is painted
// on it, so a new rating only touches its own table.
//   selected: the id of the table that is open; onPick(id or null); fresh: a table rated just now glows up twice
export default function FloorScene({ design, floor, states, selected = null, onPick, fresh = false, words = "not rated" }) {
  const svg = useRef(null);
  const { box, body } = useMemo(() => drawFloor(design, floor), [design, floor]);
  const html = useMemo(() => ({ __html: body }), [body]);
  const seen = useRef(null); // table id → when its newest rating came

  useLayoutEffect(() => {
    const names = new Map(tablesOf(floor).map((t) => [t.id, titleOf(t)]));
    const was = seen.current;
    for (const g of svg.current.querySelectorAll(".tb")) {
      const s = states.get(g.dataset.id);
      if (!s) continue;
      g.dataset.mood = s.mood;
      if (s.mood !== "none") g.dataset.glow = s.mood;
      g.style.setProperty("--k", s.k.toFixed(3));
      g.querySelector(".ring")?.setAttribute("stroke-dasharray", `${(s.k * 100).toFixed(1)} 100`);
      if (s.avg) g.querySelector(".avg").textContent = s.avg.toFixed(1);
      g.classList.toggle("warned", s.mood !== "unhappy" && s.marks.includes("unhappy"));
      g.classList.toggle("sel", g.dataset.id === selected);
      for (const cup of g.querySelectorAll(".cup")) cup.dataset.mark = s.marks[cup.dataset.i] || ""; // the café: a cup for each guest who rated
      const points = g.querySelector(".pts"); // the plan: a point for each
      if (points) {
        const marks = s.marks.slice(-6);
        points.innerHTML = marks.map((m, i) => `<circle class="${m}" cx="${(i - (marks.length - 1) / 2) * 12}" cy="26" r="4"/>`).join("");
      }
      g.setAttribute("aria-label", `${names.get(g.dataset.id)}: ${s.avg ? `${s.mood}, ${s.avg.toFixed(1)} of 5, ${s.n} ${s.n === 1 ? "rating" : "ratings"}` : words}`);
      if (fresh && was && s.group && s.at > (was.get(g.dataset.id) || 0)) {
        g.classList.remove("fresh");
        void g.getBoundingClientRect();
        g.classList.add("fresh");
      }
    }
    seen.current = fresh ? new Map([...states].map(([id, s]) => [id, s.at || was?.get(id) || 0])) : null;
  }, [body, states, selected, floor, fresh, words]);

  const tableAt = (event) => event.target.closest(".tb")?.dataset.id || null;
  return (
    <svg
      ref={svg}
      className={`scene ${design}`}
      viewBox={box.map((n) => Math.round(n * 10) / 10).join(" ")}
      style={{ "--ratio": box[2] / box[3] }}
      role="group"
      aria-label="Tables as they stand in the shop"
      dangerouslySetInnerHTML={html}
      onClick={onPick && ((event) => onPick(tableAt(event)))}
      onKeyDown={
        onPick &&
        ((event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          onPick(tableAt(event));
        })
      }
      onAnimationEnd={(event) => event.animationName === "tbl-swell" && event.target.closest(".fresh")?.classList.remove("fresh")}
    />
  );
}

// a table's face in a list
export const MoodFace = ({ mood, size = 26 }) => (
  <svg className="tbl-face" data-mood={mood} width={size} height={size} viewBox="-12 -12 24 24" aria-hidden="true">
    <circle className="disc" r="11" />
    <g dangerouslySetInnerHTML={{ __html: FACE }} />
  </svg>
);
