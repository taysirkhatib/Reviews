import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { curve, r1 } from "../lib/curve";
import { num } from "../lib/text";
import { hideTip, showTip } from "./Tip";
import { zoomOf } from "./zoom";

// A CHART, drawn at the real width of its place: bars, or a line. The numbers can be read as a table under it.
//   points  [{ name, v (null = nothing then), axis (a short name), more, tone: "soft" | "part" (not over yet), key }]
//   read(point)  how a value reads; tick(value)  how it reads on the side
//   mean    a dashed line at this height; onPick(point)  what a click on a bar does
export default function Chart({ kind = "bars", points, label, first = "Day", second = "Value", read = (p) => num(p.v), tick = num, height = 220, min = 0, max, ticks, mean, onPick }) {
  const box = useRef(null);
  const fade = useId();
  const [size, setSize] = useState([0, 0]);
  const [over, setOver] = useState(null); // the point the pointer is at

  useLayoutEffect(() => {
    const el = box.current;
    const measure = () => setSize((old) => (old[0] === el.clientWidth && old[1] === el.clientHeight ? old : [el.clientWidth, el.clientHeight]));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => hideTip, []);

  const [w, h] = size;
  const real = points.filter((p) => p.v !== null);
  const top = max ?? niceTop(Math.max(...real.map((p) => p.v), 1));
  const marks = ticks || [min, (min + top) / 2, top];
  const pad = { l: Math.max(40, 12 + 8 * Math.max(...marks.map((t) => String(tick(t)).length))), r: 14, t: 14, b: 26 };
  const y = (v) => pad.t + (1 - (v - min) / (top - min)) * (h - pad.t - pad.b);
  const slot = (w - pad.l - pad.r) / points.length;
  const x = (i) => pad.l + slot * (i + 0.5);
  const nameOf = (p) => p.axis ?? p.name;
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor((w - pad.l) / (14 + 7.6 * Math.max(...points.map((p) => nameOf(p).length)))))));

  const near = (event) => {
    const left = (event.clientX - box.current.getBoundingClientRect().left) / zoomOf(box.current);
    return Math.min(points.length - 1, Math.max(0, Math.floor((left - pad.l) / slot)));
  };
  function onPointerMove(event) {
    const i = near(event);
    const p = points[i];
    const spot = box.current.getBoundingClientRect();
    const zoom = zoomOf(box.current);
    setOver(i);
    showTip(
      spot.left + x(i) * zoom,
      spot.top + (p.v === null ? h / 2 : y(p.v)) * zoom,
      <>
        <b>{p.v === null ? "No reviews" : read(p)}</b>
        <span>
          {p.name}
          {p.more && `, ${p.more}`}
        </span>
      </>
    );
  }
  function onPointerLeave() {
    setOver(null);
    hideTip();
  }

  const className = ["chart", over !== null && "over", onPick && "picks-bar"].filter(Boolean).join(" ");
  return (
    <>
      <div
        ref={box}
        className={className}
        style={{ height }}
        role="img"
        aria-label={label}
        onPointerMove={real.length ? onPointerMove : undefined}
        onPointerLeave={onPointerLeave}
        onClick={onPick && ((event) => onPick(points[near(event)]))}
      >
        {!real.length && <p className="empty">Nothing in this time.</p>}
        {w > 0 && real.length > 0 && (
          <svg width={w} height={h} aria-hidden="true">
            <defs>
              <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
                <stop className="from" />
                <stop className="to" offset="1" />
              </linearGradient>
            </defs>
            {marks.map((t) => (
              <g key={t}>
                <line className="grid" x1={pad.l} x2={w - pad.r} y1={r1(y(t))} y2={r1(y(t))} />
                <text className="tick" x={pad.l - 8} y={r1(y(t)) + 4} textAnchor="end">
                  {tick(t)}
                </text>
              </g>
            ))}
            {points.map((p, i) =>
              (points.length - 1 - i) % every ? null : (
                <text key={i} className="tick" x={r1(Math.min(x(i), w - nameOf(p).length * 3.8))} y={h - 7} textAnchor="middle">
                  {nameOf(p)}
                </text>
              )
            )}
            {kind === "line" ? (
              <Line points={points} x={x} y={y} floor={y(min)} fade={fade} />
            ) : (
              points.map((p, i) => <Bar key={i} left={x(i)} width={Math.min(36, slot * 0.58)} high={Math.max(0, h - pad.b - y(p.v ?? min))} floor={h - pad.b} className={`bar ${p.tone || ""} ${over === i ? "on" : ""}`.trim()} />)
            )}
            {mean > 0 && <line className="mean" x1={pad.l} x2={w - pad.r} y1={r1(y(mean))} y2={r1(y(mean))} />}
            {kind === "line" && over !== null && <line className="cross" y1={pad.t} y2={h - pad.b} x1={x(over)} x2={x(over)} />}
          </svg>
        )}
      </div>
      <details className="numbers">
        <summary>Show the numbers</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>{first}</th>
                <th>{second}</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p, i) => (
                <tr key={i}>
                  <td>{p.name}</td>
                  <td>{p.v === null ? "none" : read(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

function Bar({ left, width, high, floor, className }) {
  if (high < 0.5) return null;
  const r = Math.min(5, high, width / 2);
  return <path className={className} d={`M${r1(left - width / 2)} ${floor}v${r1(-(high - r))}q0 ${-r} ${r} ${-r}h${r1(width - 2 * r)}q${r} 0 ${r} ${r}v${r1(high - r)}z`} />;
}

// a time without reviews leaves a gap in the line
function Line({ points, x, y, floor, fade }) {
  const runs = [[]];
  points.forEach((p, i) => (p.v === null ? runs.push([]) : runs.at(-1).push([x(i), y(p.v)])));
  const end = points.findLastIndex((p) => p.v !== null);
  return (
    <>
      {runs.filter((run) => run.length).map((run) => {
        const d = curve(run);
        return (
          <g key={run[0][0]}>
            <path className="area" fill={`url(#${fade})`} d={`${d}L${r1(run.at(-1)[0])} ${floor}L${r1(run[0][0])} ${floor}Z`} />
            <path className="line" d={d} />
          </g>
        );
      })}
      <circle className="dot" cx={r1(x(end))} cy={r1(y(points[end].v))} r="5" />
    </>
  );
}

// a round number over the highest bar, whose half is a whole number too
function niceTop(v) {
  const step = 10 ** Math.floor(Math.log10(v));
  const top = [1, 2, 3, 4, 5, 6, 8, 10].map((k) => k * step).find((t) => t >= v) || v;
  return top + (top % 2);
}
