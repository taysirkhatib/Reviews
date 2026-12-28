// THE FLOOR, DRAWN: one floor (floor.js) in four designs: the architect's plan, a cut-away model, a restaurant with a lamp on
// every table, and a coffee shop whose lamps are cups. Each returns { box, body }: the SVG's viewBox and what is inside it.
// Sizes are centimetres. A table is a <g class="tb" data-id>: FloorScene.jsx sets its data-mood, --k (how fresh its rating is,
// 1 to 0) and the words on it; every colour is in scene.css. The ids of the gradients are fixed, so one floor at a time on a page.
import { R, esc, isHidden, isOut, local, rad, sizeOf, titleOf } from "./floor";

// the outdoor area behind the top wall (floor.js): how deep it is, 0 = none; and what stands in the room itself
const deepOf = (plan) => (plan.out?.on ? plan.out.d : 0);
const within = (plan) => (i) => !deepOf(plan) || !isOut(i);
const MOODS = ["happy", "okay", "unhappy"];

function seatsOf(t, plan) {
  const [w, h] = sizeOf(t);
  const gap = 21;
  const n = t.seats;
  const out = [];
  if (t.shape === "round") {
    const from = n === 2 ? 0 : n === 4 ? 45 : -90;
    for (let i = 0; i < n; i++) {
      const a = from + (i * 360) / n;
      out.push([Math.cos(rad(a)) * (w / 2 + gap), Math.sin(rad(a)) * (w / 2 + gap), a]);
    }
  } else if (t.shape === "square") {
    out.push([w / 2 + gap, 0, 0], [-w / 2 - gap, 0, 180]);
    if (n === 4) out.push([0, h / 2 + gap, 90], [0, -h / 2 - gap, -90]);
  } else {
    const ends = n >= 8 ? 1 : 0;
    const per = n / 2 - ends;
    for (let i = 0; i < per; i++) {
      const x = ((i + 0.5) / per - 0.5) * w;
      out.push([x, -h / 2 - gap, -90], [x, h / 2 + gap, 90]);
    }
    if (ends) out.push([w / 2 + gap, 0, 0], [-w / 2 - gap, 0, 180]);
  }
  const c = Math.cos(rad(t.rot || 0));
  const s = Math.sin(rad(t.rot || 0));
  const sofas = plan.items.filter((i) => i.kind === "sofa");
  return out
    .map(([x, y, a]) => ({ x: t.x + x * c - y * s, y: t.y + x * s + y * c, a: a + (t.rot || 0) }))
    .filter((p) => !sofas.some((f) => inside(f, p, 14))); // a sofa already seats that side
}

const inside = (item, p, grow = 0) => {
  const q = local(item, p);
  return Math.abs(q.x) <= item.w / 2 + grow && Math.abs(q.y) <= item.h / 2 + grow;
};

const nameSize = (name, big) => (name.length <= 2 ? big : name.length <= 6 ? big * 0.62 : big * 0.44);

export const FACE = `<g class="face"><circle class="eye" cx="-3.6" cy="-2.6" r="1.5"/><circle class="eye" cx="3.6" cy="-2.6" r="1.5"/><path class="m happy" d="M-5.4 2.2Q0 8 5.4 2.2"/><path class="m okay" d="M-4.6 4H4.6"/><path class="m unhappy" d="M-5 6Q0 .6 5 6"/></g>`;

// the small label a rated table gets: a face and the average, and a red point when one guest of the group was unhappy
const pill = (x, y, s = 1) =>
  `<g class="tb-score" transform="translate(${R(x)} ${R(y)}) scale(${s})"><rect x="-43" y="-17" width="86" height="34" rx="17"/><g transform="translate(-23 0) scale(1.15)">${FACE}</g><text class="avg" x="15" y="7"></text><circle class="warn" cx="38" cy="-13" r="7"/></g>`;

const moodGlow = (id) =>
  MOODS.map(
    (m) =>
      `<radialGradient id="${id}-${m}"><stop offset="0" style="stop-color:var(--g-${m});stop-opacity:.9"/><stop offset=".42" style="stop-color:var(--g-${m});stop-opacity:.42"/><stop offset=".74" style="stop-color:var(--g-${m});stop-opacity:.12"/><stop offset="1" style="stop-color:var(--g-${m});stop-opacity:0"/></radialGradient>`
  ).join("");

const tableTag = (t, inner, cls = "") =>
  `<g class="tb it ${cls}" data-id="${esc(t.id)}" data-mood="none" tabindex="0" role="button" aria-label="${esc(titleOf(t))}">${inner}</g>`;

/* ═══ 1. THE PLAN ═══ */
const LEAF = [...Array(11)]
  .map((_, i) => `<path d="M0 0C9 -9 11 -${i % 2 ? 22 : 28} 0 -${i % 2 ? 29 : 37}C-11 -${i % 2 ? 22 : 28} -9 -9 0 0Z" transform="rotate(${i * 32.7})"/>`)
  .join("");

function planItem(i) {
  const at = `transform="translate(${R(i.x)} ${R(i.y)}) rotate(${i.rot || 0})"`;
  const { w, h } = i;
  const box = (cls, g, rx) => `<rect class="${cls}" x="${R(-w / 2 + g)}" y="${R(-h / 2 + g)}" width="${R(Math.max(2, w - 2 * g))}" height="${R(Math.max(2, h - 2 * g))}" rx="${rx}"/>`;
  let s = "";
  if (i.kind === "wall") s = `<rect class="p-wall" x="${-w / 2}" y="-7" width="${w}" height="14"/>`;
  if (i.kind === "counter") {
    const turn = h > w ? -90 : 0;
    const upright = (((i.rot || 0) + turn) % 360 + 360) % 360;
    s = `${box("p-solid", 0, 8)}${box("p-line", 9, 4)}<text class="p-word" transform="rotate(${upright > 90 && upright <= 270 ? turn + 180 : turn})" y="6">${esc(i.label || "")}</text>`;
  }
  if (i.kind === "sofa") {
    const n = Math.max(1, Math.round(w / 90));
    s = `${box("p-solid", 0, 12)}<path class="p-line" d="M${-w / 2 + 8} ${-h / 2 + 14}H${w / 2 - 8}${[...Array(n - 1)].map((_, k) => `M${R(-w / 2 + ((k + 1) * w) / n)} ${-h / 2 + 14}V${h / 2 - 3}`).join("")}"/>`;
  }
  if (i.kind === "door")
    s = `<rect class="p-gap" x="${-w / 2}" y="-9" width="${w}" height="18"/><path class="p-line strong" d="M${-w / 2} -9V9M${w / 2} -9V9M${-w / 2} 8V${8 + w}"/><path class="p-line dash" d="M${-w / 2} ${8 + w}A${w} ${w} 0 0 0 ${w / 2} 8"/>`;
  if (i.kind === "window")
    s = `<rect class="p-gap" x="${-w / 2}" y="-9" width="${w}" height="18"/><path class="p-glass" d="M${-w / 2} -8H${w / 2}M${-w / 2} 0H${w / 2}M${-w / 2} 8H${w / 2}M${-w / 2} -8V8M${w / 2} -8V8"/>`;
  if (i.kind === "plant") s = `<g class="p-plant">${LEAF}</g>`;
  if (i.kind === "text") s = `<text class="p-word" y="6">${esc(i.label || "")}</text>`;
  const hit = i.kind === "text" || i.kind === "plant" || i.kind === "wall" ? `<rect class="hit" x="${-w / 2}" y="${-Math.max(h, 34) / 2}" width="${w}" height="${Math.max(h, 34)}"/>` : "";
  return `<g class="it thing" data-id="${esc(i.id)}" ${at}>${hit}${s}</g>`;
}

function planTable(t, plan) {
  const [w, h] = sizeOf(t);
  const round = t.shape === "round";
  const shape = (cls, g, more = "") =>
    round
      ? `<circle class="${cls}" r="${w / 2 + g}" transform="rotate(-90)" ${more}/>`
      : `<rect class="${cls}" x="${-w / 2 - g}" y="${-h / 2 - g}" width="${w + 2 * g}" height="${h + 2 * g}" rx="${Math.max(4, 16 + g)}" ${more}/>`;
  const turn = rad(t.rot || 0);
  const hx = (Math.abs(w * Math.cos(turn)) + Math.abs(h * Math.sin(turn))) / 2;
  const hy = (Math.abs(w * Math.sin(turn)) + Math.abs(h * Math.cos(turn))) / 2;
  const at = `translate(${R(t.x)} ${R(t.y)}) rotate(${t.rot || 0})`;
  const chairs = seatsOf(t, plan)
    .map(
      (p) =>
        `<g class="p-chair" transform="translate(${R(p.x)} ${R(p.y)}) rotate(${R(p.a)})"><rect x="-19" y="-20" width="36" height="40" rx="12"/><path d="M6 -25C24 -23 26 -12 26 0S24 23 6 25"/></g>`
    )
    .join("");
  return tableTag(
    t,
    `<ellipse class="aura" rx="${w / 2 + 92}" ry="${h / 2 + 92}" transform="${at}"/>${chairs}<g transform="${at}">${shape("p-top", 0)}${shape("p-line", -7)}${shape("ring-bg", 0)}${shape("ring", 0, 'pathLength="100"')}</g><g transform="translate(${R(t.x)} ${R(t.y)})"><text class="tb-num" y="${R(nameSize(t.name, 32) * 0.35)}" font-size="${nameSize(t.name, 32)}">${esc(t.name)}</text><g class="pts"></g>${pill(round ? hx * 0.78 : hx * 0.86, round ? -hy * 0.84 : -hy, 0.94)}</g>`
  );
}

function drawPlan(plan) {
  const { w: W, h: H } = plan;
  const T = 16;
  const D = deepOf(plan);
  const box = [-62, -62 - D, W + 100, H + 100 + D];
  const order = { wall: 0, counter: 1, sofa: 1, text: 1, window: 2, door: 3, plant: 4 };
  const things = plan.items.filter((i) => i.kind !== "table").sort((a, b) => order[a.kind] - order[b.kind]);
  const tables = plan.items.filter((i) => i.kind === "table");
  const hedges = (from, to, at) => {
    const n = Math.max(2, Math.round((to - from) / 34));
    return [...Array(n)]
      .map((_, k) => {
        const [x, y] = at(from + ((k + 0.5) * (to - from)) / n);
        return `<g class="p-plant" transform="translate(${R(x)} ${R(y)}) scale(.52)">${LEAF}</g>`;
      })
      .join("");
  };
  const outside = D ? `<rect class="p-terrace" x="0" y="${-D}" width="${W}" height="${D - T}"/><rect x="0" y="${-D}" width="${W}" height="${D - T}" fill="url(#pavers)"/><path class="p-line dash" d="M0 ${-T}V${-D}H${W}V${-T}"/>${hedges(6, W / 2 - 75, (x) => [x, -D])}${hedges(W / 2 + 75, W - 6, (x) => [x, -D])}${hedges(-D + 30, -T - 20, (y) => [0, y])}${hedges(-D + 30, -T - 20, (y) => [W, y])}` : "";
  const names = D ? `<text class="p-area" x="${W / 2}" y="${46 - D}">Outdoor</text><text class="p-area" x="${W / 2}" y="${H - 22}">Indoor</text>` : "";
  const metres = (cm) => `${(cm / 100).toFixed(1)} m`;
  return {
    box,
    body: `<defs>${moodGlow("pl")}<pattern id="pavers" width="120" height="120" patternUnits="userSpaceOnUse"><path class="p-paver" d="M0 0H120M0 60H120M30 0V60M90 60V120"/></pattern><pattern id="planks" width="280" height="68" patternUnits="userSpaceOnUse"><path class="p-plank" d="M0 0H280M0 34H280M70 0V34M210 34V68"/></pattern></defs>
<g class="p-dim"${D ? ` transform="translate(0 ${-D})"` : ""}><path d="M0 -42H${W}M0 -52V-32M${W} -52V-32M-6 -36L6 -48M${W - 6} -36L${W + 6} -48M-42 0V${H + D}M-52 0H-32M-52 ${H + D}H-32M-48 6L-36 -6M-48 ${H + D + 6}L-36 ${H + D - 6}${D ? `M-52 ${D}H-32` : ""}"/><g transform="translate(${W / 2} -42)"><rect x="-40" y="-13" width="80" height="26"/><text y="6">${metres(W)}</text></g><g transform="translate(-42 ${D + H / 2}) rotate(-90)"><rect x="-40" y="-13" width="80" height="26"/><text y="6">${metres(H)}</text></g>${D ? `<g transform="translate(-42 ${D / 2}) rotate(-90)"><rect x="-40" y="-13" width="80" height="26"/><text y="6">${metres(D)}</text></g>` : ""}</g>${outside}
<rect class="p-floor" width="${W}" height="${H}"/><rect width="${W}" height="${H}" fill="url(#planks)"/>
<path class="p-wall" fill-rule="evenodd" d="M${-T} ${-T}H${W + T}V${H + T}H${-T}ZM0 0V${H}H${W}V0Z"/>
${names}${things.map(planItem).join("")}${tables.map((t) => planTable(t, plan)).join("")}`,
  };
}

/* ═══ a very small 3D pen for the other two ═══ */
function modelCamera() {
  const f = rad(27);
  const e = rad(43);
  const c = Math.cos(f);
  const s = Math.sin(f);
  const P = (x, y, z = 0) => [x * c - y * s, (x * s + y * c) * Math.sin(e) - z * Math.cos(e)];
  P.depth = (x, y) => x * s + y * c;
  P.to = () => [s, c];
  return P;
}
function roomCamera({ w: W, h, out }) {
  const D = out?.on ? out.d : 0;
  const H = h + D;
  const p = rad(43);
  const dist = 1.95 * Math.max(W, H * 1.4);
  const cx = W / 2;
  const camY = H * 0.5 + dist * Math.cos(p);
  const camZ = dist * Math.sin(p);
  const P = (x, y, z = 0) => {
    const dy = y + D - camY;
    const dz = z - camZ;
    const k = dist / (-dy * Math.cos(p) - dz * Math.sin(p));
    return [cx + (x - cx) * k, -(-dy * Math.sin(p) + dz * Math.cos(p)) * k];
  };
  P.depth = (x, y) => y;
  P.to = (x, y) => [cx - x, camY - y - D];
  return P;
}
const path = (a) => `M${a.map((p) => `${R(p[0])} ${R(p[1])}`).join("L")}Z`;
const circle = (x, y, r, n = 36) => [...Array(n)].map((_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);
const turned = (item, pts) => {
  const c = Math.cos(rad(item.rot || 0));
  const s = Math.sin(rad(item.rot || 0));
  return pts.map(([x, y]) => [item.x + x * c - y * s, item.y + x * s + y * c]);
};
const rect = (item, w, h) => turned(item, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]);
const softRect = (item, w, h, r) =>
  turned(
    item,
    [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]].flatMap(([x, y, a]) =>
      [0, 22.5, 45, 67.5, 90].map((b) => [x + r * Math.cos(rad(a + b)), y + r * Math.sin(rad(a + b))])
    )
  );
const lift = (P, pts, z) => pts.map((p) => P(p[0], p[1], z));
function hull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const q of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half(p.reverse())];
}
const flat = (P, pts, z, cls) => `<path class="${cls}" d="${path(lift(P, pts, z))}"/>`;
// a soft light lying on the floor or on a table: an ellipse laid down flat, so its edge stays soft however the thing is turned
function lay(P, i, w, h, z, cls) {
  const o = P(i.x, i.y, z);
  const [e, f] = [P(i.x + 1, i.y, z), P(i.x, i.y + 1, z)].map((q) => [q[0] - o[0], q[1] - o[1]]);
  const [c, d] = [Math.cos(rad(i.rot || 0)), Math.sin(rad(i.rot || 0))];
  const m = [e[0] * c + f[0] * d, e[1] * c + f[1] * d, f[0] * c - e[0] * d, f[1] * c - e[1] * d, ...o].map((n) => Math.round(n * 1000) / 1000);
  return `<ellipse class="${cls}" rx="${w / 2}" ry="${h / 2}" transform="matrix(${m.join(" ")})"/>`;
}
// the walls and the floor of a room as one shape, and gradients that go over it as if it were the picture's own frame
const roomShape = (P, W, H, high) => path(hull([0, high].flatMap((z) => lift(P, [[0, 0], [W, 0], [W, H], [0, H]], z))));
const framed = (x, y, w, h) => `gradientUnits="userSpaceOnUse" gradientTransform="matrix(${R(w)} 0 0 ${R(h)} ${R(x)} ${R(y)})"`;
const solid = (P, a, z0, b, z1, side, top) => `<path class="${side}" d="${path(hull([...lift(P, a, z0), ...lift(P, b, z1)]))}"/>${top ? flat(P, b, z1, top) : ""}`;
const drum = (P, x, y, r0, z0, r1, z1, side, top) => solid(P, circle(x, y, r0, 28), z0, circle(x, y, r1, 28), z1, side, top);

// a box with its two visible sides in two shades (m-a, m-b) and its top (m-t)
function box3(P, item, w, h, z0, z1, m) {
  const c = rect(item, w, h);
  const to = P.to(item.x, item.y);
  let s = "";
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4];
    const n = [b[1] - a[1], a[0] - b[0]];
    if (n[0] * to[0] + n[1] * to[1] <= 0) return;
    s += `<path class="${m}-${Math.abs(n[0]) > Math.abs(n[1]) ? "a" : "b"}" d="${path([P(...a, z0), P(...b, z0), P(...b, z1), P(...a, z1)])}"/>`;
  });
  return s + flat(P, c, z1, `${m}-t`);
}

// a tub chair: a round seat inside a curved back that slopes down to the arms
function chair3(P, seat, lit) {
  const to = P.to(seat.x, seat.y);
  const N = 14;
  const span = 112;
  const at = (i, r) => {
    const a = rad(seat.a - span + (2 * span * i) / N);
    return [seat.x + r * Math.cos(a), seat.y + r * Math.sin(a)];
  };
  const top = (i) => 77 - 20 * Math.abs((2 * i) / N - 1) ** 2.2;
  const near = [...Array(N)].map((_, i) => {
    const a = rad(seat.a - span + (2 * span * (i + 0.5)) / N);
    return Math.cos(a) * to[0] + Math.sin(a) * to[1] > 0;
  });
  const runs = [];
  near.forEach((v, i) => {
    const last = runs[runs.length - 1];
    if (last && last.near === v) last.to = i + 1;
    else runs.push({ near: v, from: i, to: i + 1 });
  });
  const strip = (run) => {
    const idx = [...Array(run.to - run.from + 1)].map((_, k) => run.from + k);
    const back = idx.slice().reverse();
    const r = run.near ? 27 : 22;
    const face = path([...idx.map((i) => P(...at(i, r), run.near ? 12 : 42)), ...back.map((i) => P(...at(i, r), top(i)))]);
    const rim = path([...idx.map((i) => P(...at(i, 22), top(i))), ...back.map((i) => P(...at(i, 27), top(i)))]);
    return `<path class="${run.near ? "ch-out" : "ch-in"}" d="${face}"/>${!run.near && lit ? `<path class="catch" d="${face}"/>` : ""}<path class="ch-rim" d="${rim}"/>`;
  };
  return (
    runs.filter((r) => !r.near).map(strip).join("") +
    drum(P, seat.x, seat.y, 20, 10, 22, 44, "ch-side", "ch-seat") +
    (lit ? flat(P, circle(seat.x, seat.y, 22, 20), 44, "catch soft") : "") +
    runs.filter((r) => r.near).map(strip).join("")
  );
}

const topOf = (t, grow = 0) => {
  const [w, h] = sizeOf(t);
  return t.shape === "round" ? circle(t.x, t.y, w / 2 + grow, 44) : softRect(t, w + 2 * grow, h + 2 * grow, 14 + Math.max(0, grow * 0.6));
};
// a glow stops at the front edge of the floor
const ground = (P, W, H) => {
  const [x, y] = P(0, H, 0);
  return `<clipPath id="ground"><rect x="${R(x - 400)}" y="${R(y - 2000)}" width="${R(P(W, H, 0)[0] - x + 800)}" height="2000"/></clipPath>`;
};
const auraOf = (P, t, grow, turned) => {
  const [w, h] = sizeOf(t);
  return turned && t.shape !== "round" ? lay(P, t, w + 2 * grow, h + 2 * grow, 0, "aura") : flat(P, topOf(t, grow), 0, "aura");
};
const legsOf = (t) => {
  const [w] = sizeOf(t);
  return t.shape === "long" ? turned(t, [[-w * 0.3, 0], [w * 0.3, 0]]) : [[t.x, t.y]];
};

function chairsAround(P, t, plan, lit) {
  const mid = P.depth(t.x, t.y);
  const seats = seatsOf(t, plan).sort((a, b) => P.depth(a.x, a.y) - P.depth(b.x, b.y));
  const draw = (list) => list.map((s) => chair3(P, s, lit)).join("");
  return [draw(seats.filter((s) => P.depth(s.x, s.y) < mid - 1)), draw(seats.filter((s) => P.depth(s.x, s.y) >= mid - 1))];
}

// the doors and windows of one wall, as stretches: [{ from, to, kind: "wall" | "window" | "door" }]
function stretches(length, openings) {
  const out = [];
  let at = 0;
  openings
    .sort((a, b) => a.at - b.at)
    .forEach((o) => {
      const from = Math.max(at, o.at - o.w / 2);
      const to = Math.min(length, o.at + o.w / 2);
      if (to <= from) return;
      if (from > at) out.push({ from: at, to: from, kind: "wall" });
      out.push({ from, to, kind: o.kind });
      at = to;
    });
  if (at < length) out.push({ from: at, to: length, kind: "wall" });
  return out;
}
const OPEN = (i) => i.kind === "door" || i.kind === "window";
function outer(plan, side) {
  const on = { top: (i) => i.y < 0 && !isOut(i), bottom: (i) => i.y > plan.h, left: (i) => i.x < 0, right: (i) => i.x > plan.w }[side];
  const flatWall = side === "top" || side === "bottom";
  return stretches(
    flatWall ? plan.w : plan.h,
    plan.items.filter((i) => OPEN(i) && on(i)).map((i) => ({ at: flatWall ? i.x : i.y, w: i.w, kind: i.kind }))
  );
}
function inner(plan, wall) {
  const holes = plan.items
    .filter((i) => OPEN(i))
    .map((i) => ({ i, q: local(wall, i) }))
    .filter(({ q }) => Math.abs(q.y) < 6 && Math.abs(q.x) < wall.w / 2)
    .map(({ i, q }) => ({ at: q.x + wall.w / 2, w: i.w, kind: i.kind }));
  return stretches(wall.w, holes).map((s) => {
    const [[x, y]] = turned(wall, [[(s.from + s.to) / 2 - wall.w / 2, 0]]);
    return { ...s, x, y, rot: wall.rot, w: s.to - s.from };
  });
}

const seams = (P, i, top) => {
  const [[bx, by]] = turned({ ...i, x: 0, y: 0 }, [[0, -1]]);
  const to = P.to(i.x, i.y);
  if (bx * to[0] + by * to[1] <= 0) return "";
  const n = Math.max(1, Math.round(i.w / 90));
  return `<path class="seam" d="${[...Array(n - 1)]
    .map((_, k) => {
      const [[x, y]] = turned(i, [[-i.w / 2 + ((k + 1) * i.w) / n, -i.h / 2]]);
      const a = P(x, y, 5);
      const b = P(x, y, top);
      return `M${R(a[0])} ${R(a[1])}L${R(b[0])} ${R(b[1])}`;
    })
    .join("")}"/>`;
};
const leaves = (P, i, z, size) => {
  const [x, y] = P(i.x, i.y, z);
  return `<g class="leaves" transform="translate(${R(x)} ${R(y)}) scale(${size})">${[-78, -56, -38, -20, -4, 12, 28, 46, 64, 82]
    .map((a, k) => `<path class="l${k % 3}" d="M0 0C${7} -16 ${9} -${40 + (k % 3) * 8} 0 -${58 + (k % 4) * 7}C-8 -${38 + (k % 3) * 8} -6 -14 0 0Z" transform="rotate(${a})"/>`)
    .join("")}</g>`;
};

const sorted = (P, plan, draw, some) =>
  plan.items
    .filter(some)
    .map((i) => ({ d: P.depth(i.x, i.y), s: draw(i) }))
    .sort((a, b) => a.d - b.d)
    .map((x) => x.s)
    .join("");

/* ═══ THE OUTDOOR AREA, for the three designs in 3D ═══ */
// a hedge in long boxes around it, open where the guests come in
function hedge(P, plan, side) {
  const { w: W, out: { d } } = plan;
  const run = (from, to, across) => {
    const len = to - from;
    const mid = (from + to) / 2;
    const item = across ? { x: mid, y: -d + 16, rot: 0 } : { x: side === "left" ? 14 : W - 14, y: mid, rot: 0 };
    const n = Math.max(2, Math.round(len / 24));
    const green = [...Array(n)]
      .map((_, k) => {
        const at = from + ((k + 0.5) * len) / n;
        return leaves(P, across ? { x: at, y: item.y } : { x: item.x, y: at }, 36, 0.44);
      })
      .join("");
    return box3(P, item, across ? len : 24, across ? 24 : len, 0, 38, "hb") + green;
  };
  if (side === "far") return run(10, W * 0.5 - 75, true) + run(W * 0.5 + 75, W - 10, true);
  return run(-d + 44, -34, false);
}
// strings of small lamps over it
function strings(P, plan) {
  const { w: W, out: { d } } = plan;
  const one = (y, from, to, k) => {
    const pts = [...Array(k + 1)].map((_, n) => {
      const u = n / k;
      return P(from + (to - from) * u, y, 262 - 46 * Math.sin(Math.PI * ((u * 2) % 1)));
    });
    return `<path class="wire" d="M${pts.map((p) => `${R(p[0])} ${R(p[1])}`).join("L")}"/>${pts.map((p) => `<circle class="bulb-glow" cx="${R(p[0])}" cy="${R(p[1] + 3)}" r="15"/><circle class="bulb" cx="${R(p[0])}" cy="${R(p[1] + 3)}" r="3.6"/>`).join("")}`;
  };
  const posts = [14, W / 2, W - 14].map((x) => solid(P, rect({ x, y: -d + 16 }, 6, 6), 38, rect({ x, y: -d + 16 }, 6, 6), 262, "tpost")).join("");
  return `${posts}<radialGradient id="bulbg"><stop offset="0" stop-color="#ffd58f"/><stop offset=".35" stop-color="#ffc46f" stop-opacity=".45"/><stop offset="1" stop-color="#ffc46f" stop-opacity="0"/></radialGradient><g class="strings">${one(-d + 16, 14, W - 14, 26)}</g>`;
}
function paving(P, plan, wide) {
  const { w: W, out: { d } } = plan;
  const lines = [];
  for (let y = -d; y < 0; y += 60) lines.push([P(-wide, y), P(W + wide, y)]);
  let k = 0;
  for (let y = -d; y < 0; y += 60, k++) for (let x = -wide + (k % 2 ? 60 : 0); x < W + wide; x += 120) lines.push([P(x, y), P(x, Math.min(0, y + 60))]);
  return `${flat(P, [[-wide, -d], [W + wide, -d], [W + wide, 0], [-wide, 0]], 0, "terrace")}<path class="pavers" d="${lines.map(([a, b]) => `M${R(a[0])} ${R(a[1])}L${R(b[0])} ${R(b[1])}`).join("")}"/>`;
}
// the wall between: cut low, or a glass front one sees through; open where a door is
function between(P, plan, m, T = 13) {
  const glass = plan.out.wall === "glass";
  const HI = 226;
  const line = (a, z0, b, z1) => {
    const [p, q] = [P(a, 0, z0), P(b, 0, z1)];
    return `M${R(p[0])} ${R(p[1])}L${R(q[0])} ${R(q[1])}`;
  };
  const pane = (a, b, z0, c, d, z1) => path([P(a, 0, z0), P(b, 0, z0), P(c, 0, z1), P(d, 0, z1)]);
  const doors = { ...plan, items: plan.items.filter((i) => i.kind === "door") };
  const parts = outer(doors, "top").map(({ from, to, kind }) => {
    const frame = line(from, 0, from, HI) + line(to, 0, to, HI) + line(from, HI, to, HI);
    if (kind === "door") return glass ? `<path class="gf-bar" d="${frame}"/>` : "";
    const len = to - from;
    const wall = box3(P, { x: (from + to) / 2, y: -T / 2, rot: 0 }, len, T, 0, glass ? 14 : 46, m);
    if (!glass) return wall;
    const n = Math.max(1, Math.round(len / 125));
    const at = (k) => from + (len * k) / n;
    const shine = [...Array(n)].map((_, k) => `<path class="gf-shine" d="${pane(at(k + 0.12), at(k + 0.3), 60, at(k + 0.62), at(k + 0.44), 205)}"/>`).join("");
    const bars = [...Array(n - 1)].map((_, k) => line(at(k + 1), 0, at(k + 1), HI)).join("");
    return `${wall}<path class="gf" d="${pane(from, to, 14, to, from, HI)}"/>${shine}<path class="gf-bar" d="${frame}${bars}"/>`;
  });
  return `<g class="between">${parts.join("")}</g>`;
}

/* ═══ 2. THE MODEL ═══ */
function drawModel(plan) {
  const { w: W, h: H } = plan;
  const P = modelCamera();
  const T = 14;
  const HIGH = 132;
  const wallSide = (side) => {
    const flatWall = side === "top" || side === "bottom";
    return outer(plan, side)
      .map((s) => {
        const mid = (s.from + s.to) / 2;
        const len = s.to - s.from;
        const item = flatWall ? { x: mid, y: side === "top" ? -T / 2 : H + T / 2, rot: 0 } : { x: side === "left" ? -T / 2 : W + T / 2, y: mid, rot: 0 };
        const w = flatWall ? len : T;
        const h = flatWall ? T : len;
        const back = side === "top" || side === "left";
        if (s.kind === "door") return box3(P, item, w, h, -16, 1, "fl");
        if (!back) return box3(P, item, w, h, -16, s.kind === "window" ? 5 : 11, "w");
        if (s.kind === "wall") return box3(P, item, w, h, -16, HIGH, "w");
        const a = flatWall ? [s.from, 0] : [0, s.from];
        const b = flatWall ? [s.to, 0] : [0, s.to];
        const pane = path([P(...a, 34), P(...b, 34), P(...b, HIGH), P(...a, HIGH)]);
        const n = Math.max(1, Math.round(len / 100));
        const bars = [...Array(n + 1)]
          .map((_, k) => {
            const q = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
            const [p0, p1] = [P(...q, 34), P(...q, HIGH)];
            return `M${R(p0[0])} ${R(p0[1])}L${R(p1[0])} ${R(p1[1])}`;
          })
          .join("");
        const [t0, t1] = [P(...a, HIGH), P(...b, HIGH)];
        return `${box3(P, item, w, h, -16, 34, "w")}<path class="glass" d="${pane}"/><path class="bars" d="${bars}M${R(t0[0])} ${R(t0[1])}L${R(t1[0])} ${R(t1[1])}"/>`;
      })
      .join("");
  };
  const floor = [[0, 0], [W, 0], [W, H], [0, H]];
  const tiles = [];
  for (let x = 100; x < W; x += 100) tiles.push([P(x, 0), P(x, H)]);
  for (let y = 100; y < H; y += 100) tiles.push([P(0, y), P(W, y)]);

  const draw = (i) => {
    if (i.kind === "wall") return inner(plan, i).filter((s) => s.kind !== "door").map((s) => box3(P, s, s.w, 13, 0, s.kind === "window" ? 40 : 78, "w")).join("");
    if (i.kind === "counter") {
      const [x, y] = P(i.x, i.y, 100);
      return `${flat(P, rect({ ...i, x: i.x + 12, y: i.y + 12 }, i.w, i.h), 0, "shade")}${box3(P, i, i.w - 10, i.h - 10, 0, 92, "c")}${box3(P, i, i.w, i.h, 92, 100, "ct")}<text class="word dark" x="${R(x)}" y="${R(y + 6)}">${esc(i.label || "")}</text>`;
    }
    if (i.kind === "sofa") {
      const [[bx, by]] = turned(i, [[0, -i.h / 2 + 8]]);
      const parts = [
        [P.depth(i.x, i.y), box3(P, i, i.w, i.h, 0, 44, "s")],
        [P.depth(bx, by), box3(P, { ...i, x: bx, y: by }, i.w, 16, 0, 84, "s") + seams(P, i, 84)],
      ].sort((a, b) => a[0] - b[0]);
      return parts.map((p) => p[1]).join("");
    }
    if (i.kind === "plant") return `${flat(P, circle(i.x + 8, i.y + 8, 24), 0, "shade")}${drum(P, i.x, i.y, 15, 0, 20, 34, "pot", "pot-t")}${leaves(P, i, 34, 1)}`;
    if (i.kind === "text") {
      const [x, y] = P(i.x, i.y, 0);
      return `<text class="word" x="${R(x)}" y="${R(y + 6)}">${esc(i.label || "")}</text>`;
    }
    if (i.kind !== "table") return "";
    const [w, h] = sizeOf(i);
    const [back, front] = chairsAround(P, i, plan, false);
    const r = Math.min(w, h) * 0.34;
    const top = P(i.x, i.y, 78);
    const n = P(i.x, i.y, 78);
    return tableTag(
      i,
      `${auraOf(P, i, 88, true)}${flat(P, topOf({ ...i, x: i.x + 12, y: i.y + 12 }, 6), 0, "shade")}${back}${legsOf(i).map(([x, y]) => drum(P, x, y, 20, 0, 18, 4, "ped", "ped-t") + drum(P, x, y, 5, 4, 5, 70, "ped")).join("")}${solid(P, topOf(i), 70, topOf(i), 77, "tt-side", "tt")}${flat(P, topOf(i), 77, "tt-mood")}${front}<path class="beam" d="${path(hull([...lift(P, circle(i.x, i.y, r), 78), ...lift(P, circle(i.x, i.y, r * 1.25), 208)]))}"/><text class="tb-num" x="${R(n[0])}" y="${R(n[1] + nameSize(i.name, 34) * 0.35)}" font-size="${nameSize(i.name, 34)}">${esc(i.name)}</text>${pill(top[0], P(i.x, i.y, 182)[1], 1.06)}`
    );
  };
  const D = deepOf(plan);
  const corners = [...(D ? [P(0, -D, 150), P(W, -D, 150), P(0, -D, -16), P(W, -D, 60)] : []), P(0, 0, HIGH), P(W, 0, HIGH), P(0, H, HIGH), P(W, H, -16), P(0, H, -16), P(W, 0, -16)];
  const xs = corners.map((p) => p[0]);
  const ys = corners.map((p) => p[1]);
  const box = [Math.min(...xs) - 34, Math.min(...ys) - 46, Math.max(...xs) - Math.min(...xs) + 68, Math.max(...ys) - Math.min(...ys) + 82];
  return {
    box,
    body: `<defs>${moodGlow("mo")}${MOODS.map((m) => `<linearGradient id="beam-${m}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" style="stop-color:var(--g-${m});stop-opacity:.72"/><stop offset=".55" style="stop-color:var(--g-${m});stop-opacity:.2"/><stop offset="1" style="stop-color:var(--g-${m});stop-opacity:0"/></linearGradient>`).join("")}<linearGradient id="mo-chair"><stop offset="0" style="stop-color:var(--m-ch1)"/><stop offset=".45" style="stop-color:var(--m-ch2)"/><stop offset="1" style="stop-color:var(--m-ch3)"/></linearGradient></defs>
${flat(P, [[-14, -14 - D], [W + 60, -14 - D], [W + 60, H + 60], [-14, H + 60]], -16, "ground")}${D ? `${box3(P, { x: W / 2, y: -D / 2, rot: 0 }, W + 28, D, -16, -1, "w")}${paving(P, plan, 0)}${hedge(P, plan, "far")}${hedge(P, plan, "left")}${sorted(P, plan, draw, isOut)}${hedge(P, plan, "right")}` : ""}
${flat(P, floor, 0, "floor")}<path class="tiles" d="${tiles.map(([a, b]) => `M${R(a[0])} ${R(a[1])}L${R(b[0])} ${R(b[1])}`).join("")}"/>
${wallSide("left")}${D ? between(P, plan, "w", 14) : wallSide("top")}${sorted(P, plan, draw, within(plan))}${wallSide("right")}${wallSide("bottom")}`,
  };
}

/* ═══ 3. THE LAMPS ═══ */
// the same numbers every time, so the city outside the window doesn't jump
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;

let STONE = "";
function stone() {
  if (STONE) return STONE;
  const c = document.createElement("canvas");
  c.width = c.height = 220;
  const g = c.getContext("2d");
  const next = seeded(91);
  for (let i = 0; i < 520; i++) {
    const r = 3 + next() * 26;
    const x = next() * 220;
    const y = next() * 220;
    const light = next() > 0.5;
    for (const dx of [-220, 0, 220])
      for (const dy of [-220, 0, 220]) {
        const f = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        f.addColorStop(0, light ? "rgba(255,238,214,.09)" : "rgba(20,12,6,.13)");
        f.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = f;
        g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
      }
  }
  return (STONE = c.toDataURL("image/png"));
}

// every colour is a variable (scene.css): the same room by day, at sunset and at night
function drawLamps(plan) {
  const { w: W, h: H } = plan;
  const P = roomCamera(plan);
  const HIGH = 300;
  const D = deepOf(plan);
  const STREET = 700; // it goes on beside the shop, behind the outdoor area
  const quad = (a, b, z0, z1, cls, more = "") => `<path class="${cls}" ${more} d="${path([P(...a, z0), P(...b, z0), P(...b, z1), P(...a, z1)])}"/>`;
  const line = (a, z0, b, z1) => {
    const p = P(...a, z0);
    const q = P(...b, z1);
    return `M${R(p[0])} ${R(p[1])}L${R(q[0])} ${R(q[1])}`;
  };
  const next = seeded(20);
  const city = (from, to) => {
    let s = "";
    let lights = "";
    for (const far of [1, 0]) {
      let x = from - 10;
      while (x < to) {
        const w = 26 + next() * (far ? 34 : 46);
        const top = far ? 110 + next() * 120 : 62 + next() * 92;
        const x1 = Math.min(to, x + w);
        const x0 = Math.max(from, x);
        if (x1 > x0) {
          s += quad([x0, -D], [x1, -D], 14, top, far ? "tower far" : "tower");
          for (let z = 24; z < top - 6; z += 9)
            for (let u = x0 + 5; u < x1 - 6; u += 8)
              if (next() > (far ? 0.72 : 0.8)) {
                const [px, py] = P(u, -D, z);
                lights += `<rect class="${next() > 0.75 ? "lt cold" : "lt"}" x="${R(px)}" y="${R(py)}" width="${far ? 2.2 : 3}" height="${far ? 2.6 : 3.4}" opacity="${R(0.35 + next() * 0.65)}"/>`;
              }
        }
        x += w + (far ? 2 : 10 + next() * 26);
      }
    }
    return `${s}<g class="lights">${lights}</g>`;
  };
  const wide = D ? { from: -STREET, to: W + STREET } : outer(plan, "top").filter((o) => o.kind === "window").sort((a, b) => b.to - b.from - (a.to - a.from))[0];
  const sol = (o) => {
    if (o.from !== wide.from) return "";
    const [cx, cy] = P(o.from + (o.to - o.from) * (D ? 0.42 : 0.36), -D, 142);
    return `<clipPath id="pane"><path d="${path([P(o.from, -D, 0), P(o.to, -D, 0), P(o.to, -D, HIGH), P(o.from, -D, HIGH)])}"/></clipPath><g class="sol" clip-path="url(#pane)"><circle cx="${R(cx)}" cy="${R(cy)}" r="150" fill="url(#halo)"/><circle class="ball" cx="${R(cx)}" cy="${R(cy)}" r="25"/></g>`;
  };
  const back = outer(plan, "top")
    .map((s) => {
      const a = [s.from, 0];
      const b = [s.to, 0];
      if (s.kind === "wall") return `${quad(a, b, 0, HIGH, "plaster")}${quad(a, b, 0, 128, "cove")}`;
      if (s.kind === "door") return `${quad(a, b, 0, HIGH, "plaster")}${quad(a, b, 0, 208, "way")}`;
      const n = Math.max(1, Math.round((s.to - s.from) / 110));
      return `${quad(a, b, 0, HIGH, "sky")}${sol(s)}${city(s.from, s.to)}${quad(a, b, 0, 12, "sill")}${quad(a, b, HIGH - 16, HIGH, "sill")}<path class="mullion" d="${[...Array(n + 1)].map((_, k) => { const x = s.from + ((s.to - s.from) * k) / n; return line([x, 0], 0, [x, 0], HIGH); }).join("")}"/>`;
    })
    .join("");
  const side = (name) => {
    const x = name === "left" ? 0 : W;
    return outer(plan, name)
      .map((s) => {
        const a = [x, s.from];
        const b = [x, s.to];
        if (s.kind === "window") return `${quad(a, b, 0, HIGH, "plaster dim")}${quad(a, b, 20, 206, "sky side")}<path class="mullion" d="${line(a, 20, a, 206)}${line(b, 20, b, 206)}${line(a, 206, b, 206)}${line(a, 20, b, 20)}${line([x, (s.from + s.to) / 2], 20, [x, (s.from + s.to) / 2], 206)}"/>`;
        if (s.kind === "door") return `${quad(a, b, 0, HIGH, "plaster dim")}${quad(a, b, 0, 208, "way")}<path class="frame" d="${line(a, 0, a, 208)}${line(b, 0, b, 208)}${line(a, 208, b, 208)}"/>`;
        return quad(a, b, 0, HIGH, "plaster dim");
      })
      .join("");
  };
  const boards = [];
  for (let x = 70; x < W; x += 70) boards.push(line([x, 0], 0, [x, H], 0));

  // the sun on the floor, a patch for every pane: short by day, long and low at sunset
  const patches = (cls, lean, reach) =>
    `<g class="${cls}">${outer(plan, "top").filter((o) => o.kind === "window").flatMap((o) => {
      const n = Math.max(1, Math.round((o.to - o.from) / 110));
      const w = (o.to - o.from) / n;
      const fall = (x, z) => [Math.min(W, Math.max(0, x - z * lean)), Math.min(H, z * reach)];
      return [...Array(n)].map((_, k) => flat(P, [fall(o.from + k * w + 5, 14), fall(o.from + (k + 1) * w - 5, 14), fall(o.from + (k + 1) * w - 5, 282), fall(o.from + k * w + 5, 282)], 0, "beamed"));
    }).join("")}</g>`;

  const lamp = (i) => {
    const z = 77;
    const [hx, hy] = P(i.x, i.y, z + 50);
    const d = (r0, z0, r1, z1, side, top) => drum(P, i.x, i.y, r0, z + z0, r1, z + z1, side, top);
    return `<circle class="haze" cx="${R(hx)}" cy="${R(hy)}" r="128"/><g class="lamp">${flat(P, circle(i.x + 9, i.y + 6, 21), z, "lamp-shade")}${d(15, 0, 13.5, 4, "copper", "copper-t")}${d(10.5, 4, 5.6, 18, "copper")}${d(5.4, 17, 4.8, 48, "copper")}${d(19, 47, 20, 60, "band")}${d(21.5, 60, 21.5, 64, "copper", "copper-t")}${d(8, 64, 6.5, 67, "copper", "copper-t")}</g>`;
  };
  const draw = (i) => {
    if (i.kind === "wall") return inner(plan, i).filter((s) => s.kind !== "door").map((s) => box3(P, s, s.w, 13, 0, s.kind === "window" ? 44 : 104, "w")).join("");
    if (i.kind === "counter") {
      const [x, y] = P(i.x, i.y, 106);
      return `${flat(P, rect(i, i.w + 70, i.h + 70), 0, "spill")}${box3(P, i, i.w - 14, i.h - 14, 0, 98, "c")}${box3(P, i, i.w - 12, i.h - 12, 91, 98, "led")}${box3(P, i, i.w, i.h, 98, 106, "ct")}<text class="word top" x="${R(x)}" y="${R(y + 6)}">${esc(i.label || "")}</text>`;
    }
    if (i.kind === "sofa") {
      const [[bx, by]] = turned(i, [[0, -i.h / 2 + 9]]);
      return [
        [i.y, box3(P, i, i.w, i.h, 0, 44, "s")],
        [by, box3(P, { ...i, x: bx, y: by }, i.w, 18, 0, 82, "s") + seams(P, i, 82)],
      ].sort((a, b) => a[0] - b[0]).map((p) => p[1]).join("");
    }
    if (i.kind === "plant") return `${flat(P, circle(i.x + 6, i.y + 5, 26), 0, "shade")}${drum(P, i.x, i.y, 15, 0, 21, 38, "pot", "pot-t")}${leaves(P, i, 38, 1.12)}`;
    if (i.kind === "text") {
      const [x, y] = P(i.x, i.y, 0);
      return `<text class="word" x="${R(x)}" y="${R(y + 6)}">${esc(i.label || "")}</text>`;
    }
    if (i.kind !== "table") return "";
    const [w, h] = sizeOf(i);
    const turn = rad(i.rot || 0);
    const hy = (Math.abs(w * Math.sin(turn)) + Math.abs(h * Math.cos(turn))) / 2;
    const [behind, front] = chairsAround(P, i, plan, true);
    const plate = P(i.x, i.y + hy * 0.74, 79);
    const pw = Math.max(30, 14 + i.name.length * 12);
    return tableTag(
      i,
      `${flat(P, topOf(i, 26), 0, "shade")}<g clip-path="url(#ground)">${auraOf(P, i, 118, (i.rot || 0) % 90)}</g>${behind}${legsOf(i).map(([x, y]) => drum(P, x, y, 26, 0, 24, 4, "ped", "ped-t") + drum(P, x, y, 9, 4, 8, 71, "ped")).join("")}${solid(P, topOf(i, -2), 70, topOf(i), 77, "tt-side", "tt")}${flat(P, topOf(i), 77, "grain")}${flat(P, topOf(i), 77, "pool")}${flat(P, topOf(i), 77, "edge")}${lamp(i)}<g class="plate" transform="translate(${R(plate[0])} ${R(plate[1])})"><rect x="${-pw / 2}" y="-13" width="${pw}" height="25" rx="5"/><text class="tb-num" y="6.5" font-size="${i.name.length > 6 ? 14 : 19}">${esc(i.name)}</text></g>${front}${pill(P(i.x, i.y, 0)[0], P(i.x, i.y, 188)[1], 1)}`
    );
  };
  const mass = (x0, x1) => flat(P, [[x0, 0], [x1, 0], [x1, H], [x0, H]], HIGH, "mass");
  const yard = () => {
    const far = `${quad([-STREET, -D], [W + STREET, -D], 0, HIGH, "sky")}${sol(wide)}${city(-STREET, W + STREET)}`;
    return `${far}${paving(P, plan, STREET)}<path class="dusk" d="${path([P(-STREET, -D, HIGH), P(W + STREET, -D, HIGH), P(W + STREET, 0, 0), P(-STREET, 0, 0)])}"/>${strings(P, plan)}${hedge(P, plan, "far")}${hedge(P, plan, "left")}${hedge(P, plan, "right")}${sorted(P, plan, draw, isOut)}${mass(-STREET, 0)}${mass(W, W + STREET)}`;
  };
  const [x0, bottom] = P(0, H, 0);
  const [x1] = P(W, H, 0);
  const top = P(W / 2, -D, D ? 250 : HIGH)[1];
  const room = D ? path([[x0 - STREET, top], [x1 + STREET, top], [x1 + STREET, bottom + 20], [x0 - STREET, bottom + 20]]) : roomShape(P, W, H, HIGH);
  const frame = framed(x0 - 34, top, x1 - x0 + 68, bottom - top + 16);
  const glow = (m) => `<radialGradient id="pool-${m}"><stop offset="0" style="stop-color:var(--l-${m});stop-opacity:1"/><stop offset=".3" style="stop-color:var(--g-${m});stop-opacity:.78"/><stop offset="1" style="stop-color:var(--g-${m});stop-opacity:.12"/></radialGradient><linearGradient id="band-${m}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--g-${m})"/><stop offset=".55" style="stop-color:var(--l-${m})"/><stop offset="1" style="stop-color:#fff"/></linearGradient>`;
  const across = (id, ...stops) => `<linearGradient id="${id}">${stops.map(([o, c]) => `<stop offset="${o}" style="stop-color:${c}"/>`).join("")}</linearGradient>`;
  const down = (id, ...stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1" ${id === "wash" ? frame : ""}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" style="stop-color:${c};stop-opacity:${a}"/>`).join("")}</linearGradient>`;
  return {
    box: [x0 - 34, top + 6, x1 - x0 + 68, bottom - top + 8],
    body: `<defs>${ground(P, W, H)}${moodGlow("la")}${MOODS.map(glow).join("")}
${across("copper", [0, "#3b2013"], [0.28, "#c98a5c"], [0.42, "#f0bd8d"], [0.62, "#9c5c36"], [1, "#2f190e"])}${across("copper-off", [0, "var(--co1)"], [0.3, "var(--co2)"], [0.44, "var(--co3)"], [0.64, "var(--co4)"], [1, "var(--co5)"])}${across("la-out", [0, "var(--ho1)"], [0.4, "var(--ho2)"], [1, "var(--ho3)"])}${across("la-in", [0, "var(--hi1)"], [0.5, "var(--hi2)"], [1, "var(--hi3)"])}${across("la-side", [0, "var(--hs1)"], [0.45, "var(--hs2)"], [1, "var(--hs3)"])}
${down("sky", [0, "var(--sky1)"], [0.7, "var(--sky2)"], [1, "var(--sky3)"])}${down("plaster", [0, "var(--pl1)"], [1, "var(--pl2)"])}${down("cove", [0, "#ffcf96", 0], [0.6, "#ffc98a", 0.2], [1, "#ffdcae", 0.85])}${down("spill", [0, "#ffce96", 0.34], [1, "#ffce96", 0])}${down("floorL", [0, "var(--fl1)"], [1, "var(--fl2)"])}
<pattern id="grain" width="220" height="220" patternUnits="userSpaceOnUse"><image href="${stone()}" width="220" height="220"/></pattern>
<radialGradient id="vig" cx=".5" cy=".5" r=".72" ${frame}><stop offset=".55" stop-color="#0a0705" stop-opacity="0"/><stop offset="1" stop-color="#0a0705" stop-opacity=".62"/></radialGradient><radialGradient id="halo"><stop offset="0" style="stop-color:var(--halo);stop-opacity:.95"/><stop offset=".3" style="stop-color:var(--halo);stop-opacity:.5"/><stop offset="1" style="stop-color:var(--halo);stop-opacity:0"/></radialGradient>${down("daybeam", [0, "#fff1cf", 0.62], [1, "#ffe7b4", 0.2])}${down("lowbeam", [0, "#ffb98a", 0.66], [0.55, "#ff9d6e", 0.3], [1, "#ff8d63", 0])}${down("wash", [0, "#ff8a4e", 0.3], [0.6, "#ff7a4a", 0.06], [1, "#ff7a4a", 0])}</defs>
${D ? yard() : back}${side("left")}${side("right")}
${flat(P, [[0, 0], [W, 0], [W, H], [0, H]], 0, "floor")}<path class="tiles" d="${boards.join("")}"/>${D ? "" : outer(plan, "top").filter((s) => s.kind === "wall").map((s) => flat(P, [[s.from, 0], [s.to, 0], [s.to, 150], [s.from, 150]], 0, "coveFloor")).join("")}${D ? "" : patches("sunny-day", 0.5, 1.25) + patches("sunny-low", 0.62, 2.7)}
${D ? between(P, plan, "w") : ""}${sorted(P, plan, draw, within(plan))}<path class="wash" d="${room}" fill="url(#wash)"/><path class="vig${D ? " open" : ""}" d="${room}" fill="url(#vig)"/>`,
  };
}

/* ═══ 4. THE CAFÉ LAMPS ═══ a coffee shop by day, at sunset and at night: the lamp is a porcelain cup turned upside down on its saucer */
// thin upright lines on the sides of a box that face the viewer: wood slats, leather channels
function ribs(P, item, w, h, z0, z1, step, cls) {
  const c = rect(item, w, h);
  const to = P.to(item.x, item.y);
  let d = "";
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4];
    if ((b[1] - a[1]) * to[0] + (a[0] - b[0]) * to[1] <= 0) return;
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let k = 1; k < n; k++) {
      const q = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      const [p0, p1] = [P(...q, z0), P(...q, z1)];
      d += `M${R(p0[0])} ${R(p0[1])}L${R(p1[0])} ${R(p1[1])}`;
    }
  });
  return `<path class="${cls}" d="${d}"/>`;
}

// a bentwood café chair: a round seat on four thin legs, with a double hoop for its back
function bentwood(P, seat) {
  const at = (deg, r, z) => P(seat.x + r * Math.cos(rad(seat.a + deg)), seat.y + r * Math.sin(rad(seat.a + deg)), z);
  const open = (a) => `M${a.map((p) => `${R(p[0])} ${R(p[1])}`).join("L")}`;
  const both = (d) => `<path class="bw-d" d="${d}"/><path class="bw" d="${d}"/>`;
  const mid = P.depth(seat.x, seat.y);
  const hoop = (span, high, near) => {
    const a = [...Array(25)].map((_, i) => i / 12 - 1).map((u) => ({ deg: span * u, r: 19 + 4 * (1 - u * u), z: 46 + high * (1 - Math.abs(u) ** 2.6) }));
    if (!near) return both(open(a.map((q) => at(q.deg, q.r, q.z))));
    const runs = [[]];
    a.forEach((q) => {
      const deep = P.depth(seat.x + q.r * Math.cos(rad(seat.a + q.deg)), seat.y + q.r * Math.sin(rad(seat.a + q.deg)));
      if (deep > mid) runs.at(-1).push(at(q.deg, q.r, q.z));
      else if (runs.at(-1).length) runs.push([]);
    });
    return runs.filter((r) => r.length > 1).map((r) => both(open(r))).join("");
  };
  const legs = [45, 135, 225, 315].map((d) => open([at(d, 20, 0), at(d, 16, 43)])).join("");
  return `${flat(P, circle(seat.x + 4, seat.y + 5, 23, 20), 0, "shade")}<path class="bw-leg" d="${legs}"/>${hoop(70, 41)}${hoop(38, 28)}${drum(P, seat.x, seat.y, 19.5, 42, 19.5, 46, "ch-side", "ch-seat")}${flat(P, circle(seat.x, seat.y, 14.5, 24), 46, "cane")}${flat(P, circle(seat.x, seat.y, 19.5, 24), 46, "catch")}${hoop(70, 41, true)}${hoop(38, 28, true)}`;
}

// every colour is a variable (scene.css), and what only shows at sunset or at night is a group with its own strength
function drawCafe(plan) {
  const { w: W, h: H } = plan;
  const P = roomCamera(plan);
  const HIGH = 300;
  const D = deepOf(plan);
  const STREET = 700; // it goes on beside the shop, behind the outdoor area
  const quad = (a, b, z0, z1, cls) => `<path class="${cls}" d="${path([P(...a, z0), P(...b, z0), P(...b, z1), P(...a, z1)])}"/>`;
  const line = (a, z0, b, z1) => {
    const p = P(...a, z0);
    const q = P(...b, z1);
    return `M${R(p[0])} ${R(p[1])}L${R(q[0])} ${R(q[1])}`;
  };
  const onWall = (x, z, cls, size, words) => {
    const [px, py] = P(x, 0, z);
    return `<text class="${cls}" transform="translate(${R(px)} ${R(py)}) scale(1 .84)" font-size="${size}">${words}</text>`;
  };
  const next = seeded(47);

  // the street outside: houses, a few trees, street lamps, and the café's own awning
  const street = (from, to, roofs) => {
    let s = quad([from, -D], [to, -D], 0, 34, "pave");
    let x = from - 30;
    while (x < to) {
      const w = 74 + next() * 60;
      const [x0, x1] = [Math.max(from, x), Math.min(to, x + w)];
      const top = 168 + next() * 74;
      if (x1 - x0 > 4) {
        if (x1 - x0 > 50) roofs.push([top, (x0 + x1) / 2]);
        s += quad([x0, -D], [x1, -D], 34, top, next() > 0.5 ? "house" : "house b");
        for (let z = 84; z < top - 24; z += 36) for (let u = x + 12; u < x + w - 18; u += 24) if (u > from + 2 && u + 11 < to - 2) s += quad([u, -D], [u + 11, -D], z, z + 20, (Math.round(u) * 7 + z) % 11 < 4 ? "pane on" : "pane");
      }
      x += w;
    }
    const trees = [];
    for (let t = from + 55 + next() * 30; t < to - 40; t += 150 + next() * 60) {
      trees.push(t);
      s += quad([t - 2.5, -D], [t + 2.5, -D], 26, 100, "trunk");
      for (const [dx, z, r] of [[-17, 108, 23], [18, 112, 21], [0, 132, 27]]) {
        const [cx, cy] = P(t + dx, -D, z);
        s += `<ellipse class="${dx ? "tree" : "tree b"}" cx="${R(cx)}" cy="${R(cy)}" rx="${r * 0.9}" ry="${r * 0.72}"/>`;
      }
    }
    const lamps = trees.slice(1).map((t, k) => {
      const x = (t + trees[k]) / 2;
      const [cx, cy] = P(x, -D, 146).map(R);
      return `${quad([x - 1.7, -D], [x + 1.7, -D], 22, 140, "post")}<circle cx="${cx}" cy="${cy}" r="52" fill="url(#shine)"/><circle class="globe" cx="${cx}" cy="${cy}" r="5.5"/>`;
    });
    return `${s}<g class="posts">${lamps.join("")}</g>`;
  };
  // at sunset the sun goes down behind the lowest roof of the widest window
  const wide = D ? { from: -STREET, to: W + STREET } : outer(plan, "top").filter((o) => o.kind === "window").sort((a, b) => b.to - b.from - (a.to - a.from))[0];
  const sol = (o, roofs) => {
    const low = roofs.sort((a, b) => a[0] - b[0])[0];
    if (o.from !== wide.from || !low) return "";
    const [cx, cy] = P(low[1], -D, low[0] + 9).map(R);
    return `<clipPath id="pane"><path d="${path([P(o.from, -D, 0), P(o.to, -D, 0), P(o.to, -D, HIGH), P(o.from, -D, HIGH)])}"/></clipPath><g class="sol" clip-path="url(#pane)"><circle cx="${cx}" cy="${cy}" r="170" fill="url(#halo)"/><circle class="ball" cx="${cx}" cy="${cy}" r="23"/></g>`;
  };
  const awning = (from, to) => {
    const n = Math.max(2, Math.round((to - from) / 24));
    return [...Array(n)]
      .map((_, k) => {
        const [x0, x1] = [from + ((to - from) * k) / n, from + ((to - from) * (k + 1)) / n];
        const [a, b, c, d, m] = [P(x0, 0, HIGH), P(x1, 0, HIGH), P(x1, 0, 270), P(x0, 0, 270), P((x0 + x1) / 2, 0, 246)];
        return `<path class="${k % 2 ? "awn" : "awn b"}" d="M${R(a[0])} ${R(a[1])}L${R(b[0])} ${R(b[1])}L${R(c[0])} ${R(c[1])}Q${R(m[0])} ${R(m[1])} ${R(d[0])} ${R(d[1])}Z"/>`;
      })
      .join("");
  };
  const slats = (a, b) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 16);
    return `${quad(a, b, 0, 98, "slat")}<path class="rib" d="${[...Array(Math.max(0, n - 1))].map((_, k) => { const q = [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n]; return line(q, 0, q, 98); }).join("")}"/>${quad(a, b, 98, 103, "rail")}`;
  };
  // what hangs on the wall: the menu and a shelf of cups where there is room, a small picture where there is less
  const hung = (from, to) => {
    const mid = (from + to) / 2;
    const glow = (z, rx, ry) => { const [cx, cy] = P(mid, 0, z).map(R); return `<ellipse class="wallglow" cx="${cx}" cy="${cy}" rx="${R(Math.min(rx, (to - from) / 2))}" ry="${ry}"/>`; };
    if (to - from >= 240) {
      const list = [["Espresso", "Cortado", "Flat white"], ["Filter", "Iced latte", "Cold brew"]];
      let shelf = quad([mid - 118, 0], [mid + 118, 0], 124, 128, "rail");
      for (let x = mid - 106; x < mid + 108; x += 17) {
        const p = { x, y: 9, rot: 0 };
        const r = next();
        shelf += r < 0.32 ? box3(P, p, 12, 9, 128, 148, r < 0.16 ? "bag" : "bagb") : drum(P, x, 9, 4.6, 128, 6.4, 137, "por", "por-t") + (r > 0.62 ? drum(P, x, 9, 4.6, 137, 6.4, 146, "por", "por-t") : "");
      }
      return `${glow(196, 200, 124)}${quad([mid - 104, 0], [mid + 104, 0], 172, 284, "frame-b")}${quad([mid - 99, 0], [mid + 99, 0], 176, 280, "board")}${onWall(mid, 257, "chalk script", 31, "Coffee")}${list.map((col, c) => col.map((w, k) => onWall(mid + (c ? 47 : -47), 231 - k * 19, "chalk", 14.5, w)).join("")).join("")}${shelf}`;
    }
    if (to - from < 110) return "";
    const [x, y] = P(mid, 0, 196);
    return `${glow(200, 90, 82)}${quad([mid - 36, 0], [mid + 36, 0], 148, 246, "frame-b")}${quad([mid - 32, 0], [mid + 32, 0], 152, 242, "print")}<g class="art" transform="translate(${R(x)} ${R(y)}) scale(1.5 1.26)"><path d="M-13 -6H9V3A9 9 0 0 1 0 12H-4A9 9 0 0 1 -13 3ZM9 -3H12A4.500 4.500 0 0 1 12 6H8.500M-16 16H12M-7 -11Q-10 -15 -7 -18T-7 -25M2 -11Q-1 -15 2 -18T2 -25"/></g>`;
  };
  const back = outer(plan, "top")
    .map((s) => {
      const a = [s.from, 0];
      const b = [s.to, 0];
      if (s.kind === "wall") return `${quad(a, b, 0, HIGH, "plaster")}${slats(a, b)}${hung(s.from, s.to)}`;
      if (s.kind === "door") return `${quad(a, b, 0, HIGH, "plaster")}${quad(a, b, 0, 212, "way")}<path class="frame" d="${line(a, 0, a, 212)}${line(b, 0, b, 212)}${line(a, 212, b, 212)}"/>`;
      const n = Math.max(1, Math.round((s.to - s.from) / 115));
      const roofs = [];
      const outside = street(s.from, s.to, roofs);
      return `${quad(a, b, 0, HIGH, "sky")}${sol(s, roofs)}${outside}${awning(s.from, s.to)}${quad(a, b, 0, 14, "rail")}<path class="mullion" d="${[...Array(n + 1)].map((_, k) => { const x = s.from + ((s.to - s.from) * k) / n; return line([x, 0], 0, [x, 0], HIGH); }).join("")}${line(a, 214, b, 214)}"/>`;
    })
    .join("");
  const side = (name) => {
    const x = name === "left" ? 0 : W;
    return outer(plan, name)
      .map((s) => {
        const a = [x, s.from];
        const b = [x, s.to];
        if (s.kind === "window") return `${quad(a, b, 0, HIGH, "plaster dim")}${slats(a, b)}${quad(a, b, 103, 214, "sky")}<path class="mullion" d="${line(a, 103, a, 214)}${line(b, 103, b, 214)}${line(a, 214, b, 214)}${line([x, (s.from + s.to) / 2], 103, [x, (s.from + s.to) / 2], 214)}"/>`;
        if (s.kind === "door") return `${quad(a, b, 0, HIGH, "plaster dim")}${quad(a, b, 0, 212, "way")}<path class="frame" d="${line(a, 0, a, 212)}${line(b, 0, b, 212)}${line(a, 212, b, 212)}${line(a, 60, b, 60)}"/>`;
        return `${quad(a, b, 0, HIGH, "plaster dim")}${slats(a, b)}`;
      })
      .join("");
  };

  // chevron parquet, and the sun lying on it, a patch for every window pane: short by day, long and low at sunset
  const COL = 100;
  let strips = "";
  let joints = "";
  for (let c = 0; c * COL < W; c++) {
    const [x0, x1] = [c * COL, Math.min(W, (c + 1) * COL)];
    if (c % 2) strips += flat(P, [[x0, 0], [x1, 0], [x1, H], [x0, H]], 0, "strip");
    joints += line([x0, 0], 0, [x0, H], 0);
    for (let y = -COL; y < H + COL; y += 30) {
      const rise = c % 2 ? -0.55 : 0.55;
      const [y0, y1] = [y, y + rise * (x1 - x0)];
      const cut = (v) => Math.min(1, Math.max(0, (v - y0) / (y1 - y0)));
      const [t0, t1] = [cut(rise > 0 ? 0 : H), cut(rise > 0 ? H : 0)];
      if (t1 > t0) joints += line([x0 + t0 * (x1 - x0), y0 + t0 * (y1 - y0)], 0, [x0 + t1 * (x1 - x0), y0 + t1 * (y1 - y0)], 0);
    }
  }
  const sun = (lean, reach, panes) => outer(plan, "top")
    .filter((s) => s.kind === "window")
    .flatMap((s) => {
      const n = Math.max(1, Math.round((s.to - s.from) / 115));
      const w = (s.to - s.from) / n;
      const fall = (x, z) => [Math.min(W, Math.max(0, x - z * lean)), Math.min(H, z * reach)];
      return [...Array(n)].flatMap((_, k) => panes.map(([z0, z1]) => flat(P, [fall(s.from + k * w + 5, z0), fall(s.from + (k + 1) * w - 5, z0), fall(s.from + (k + 1) * w - 5, z1), fall(s.from + k * w + 5, z1)], 0, "sun")));
    })
    .join("");

  // the coffee bar: slatted front, stone top, espresso machine, grinder and a glass case of pastries
  const bar = (i) => {
    const tall = i.h > i.w;
    const long = Math.max(i.w, i.h);
    const spot = (u, v = 0) => { const [[x, y]] = turned(i, [tall ? [v, u] : [u, v]]); return { x, y, rot: i.rot || 0 }; };
    const block = (u, l, d, z0, z1, m, v = 0) => box3(P, spot(u, v), tall ? d : l, tall ? l : d, z0, z1, m);
    const parts = [];
    const put = (u, s) => { const p = spot(u); parts.push([P.depth(p.x, p.y), s]); };
    const deep = Math.min(i.w, i.h);
    if (long >= 160) {
      const u = -long * 0.27;
      const d = Math.min(46, deep * 0.62);
      const cups = [-28, -14, 0, 14, 28].flatMap((c) => [-9, 9].map((v) => spot(u + c, v))).sort((a, b) => a.y - b.y).map((p) => drum(P, p.x, p.y, 3.6, 147, 5, 154, "por", "por-t")).join("");
      put(u, `${flat(P, rect(spot(u, 0), tall ? d + 14 : 88, tall ? 88 : d + 14), 106, "soft")}${block(u, 78, d, 106, 113, "mk")}${block(u, 74, d - 8, 113, 124, "mk")}${block(u, 78, d, 124, 145, "mc")}${block(u, 78, d, 145, 147, "mb")}${cups}`);
      const g = spot(u + 58);
      put(u + 58, `${drum(P, g.x, g.y, 9, 106, 8, 130, "mk-a", "mk-t")}${drum(P, g.x, g.y, 6, 130, 11, 150, "hop", "hop-t")}`);
    }
    if (long >= 300) {
      const u = long * 0.27;
      const d = Math.min(50, deep * 0.66);
      const buns = [-33, -17, 0, 17, 33].flatMap((c) => [-11, 9].map((v) => spot(u + c, v))).sort((a, b) => a.y - b.y).map((p, k) => drum(P, p.x, p.y, 6.4, 112, 4.4, 118, k % 3 ? "bun" : "bun b", k % 3 ? "bun-t" : "bun-t b")).join("");
      put(u, `${flat(P, rect(spot(u, 0), tall ? d + 14 : 100, tall ? 100 : d + 14), 106, "soft")}${lay(P, spot(u), tall ? deep : 180, tall ? 180 : deep, 106, "caseglow")}${block(u, 92, d, 106, 111, "bs")}${buns}${block(u, 92, d, 111, 142, "gl")}`);
    }
    const word = spot(long >= 300 ? -long * 0.005 : long >= 160 ? long * 0.24 : 0);
    const [x, y] = P(word.x, word.y, 106);
    return `${lay(P, i, i.w + 180, i.h + 180, 0, "spill")}${flat(P, rect({ ...i, x: i.x + 9, y: i.y + 8 }, i.w + 10, i.h + 10), 0, "shade")}${box3(P, i, i.w - 14, i.h - 14, 0, 98, "c")}${ribs(P, i, i.w - 14, i.h - 14, 0, 98, 13, "rib")}${box3(P, i, i.w - 12, i.h - 12, 90, 98, "led")}${box3(P, i, i.w, i.h, 98, 106, "ct")}<text class="word dark" x="${R(x)}" y="${R(y + 6)}">${esc(i.label || "")}</text>${parts.sort((a, b) => a[0] - b[0]).map((p) => p[1]).join("")}`;
  };

  // the lamp: saucer, brass stem, and the cup upside down as its shade
  const lamp = (i) => {
    const z = 77;
    const cup = [[21.5, 33], [21.5, 39], [19.5, 48], [15.5, 56], [10, 60]].flatMap(([r, up]) => lift(P, circle(i.x, i.y, r, 28), z + up));
    const at = (dx, up) => P(i.x + dx, i.y, z + up).map(R).join(" ");
    const handle = `M${at(20, 40)}C${at(35, 36)} ${at(36, 55)} ${at(17, 53)}`;
    return `<g class="lamp">${flat(P, circle(i.x + 10, i.y + 5, 23), z, "soft")}${drum(P, i.x, i.y, 13, z, 18, z + 3, "por", "por-t")}${flat(P, circle(i.x, i.y, 11, 24), z + 3, "por-in")}${drum(P, i.x, i.y, 3.2, z + 3, 2.8, z + 36, "brass")}<path class="grip-d" d="${handle}"/><path class="grip-c" d="${handle}"/><path class="cupshade" d="${path(hull(cup))}"/><path class="gleam" d="M${at(-14.5, 38)}Q${at(-14, 49)} ${at(-9, 55)}"/>${drum(P, i.x, i.y, 9, z + 59, 8.4, z + 62.5, "foot", "foot-t")}</g>`;
  };

  const draw = (i) => {
    if (i.kind === "wall") return inner(plan, i).filter((s) => s.kind !== "door").map((s) => box3(P, s, s.w, 13, 0, s.kind === "window" ? 44 : 104, "w")).join("");
    if (i.kind === "counter") return bar(i);
    if (i.kind === "sofa") {
      const [[bx, by]] = turned(i, [[0, -i.h / 2 + 9]]);
      const rest = { ...i, x: bx, y: by };
      return [
        [i.y, box3(P, i, i.w, i.h, 0, 44, "s")],
        [by, box3(P, rest, i.w, 18, 0, 82, "s") + ribs(P, rest, i.w, 18, 8, 82, 26, "seam")],
      ].sort((a, b) => a[0] - b[0]).map((p) => p[1]).join("");
    }
    if (i.kind === "plant") return `${flat(P, circle(i.x + 7, i.y + 6, 27), 0, "shade")}${drum(P, i.x, i.y, 15, 0, 21, 38, "pot", "pot-t")}${leaves(P, i, 38, 1.12)}`;
    if (i.kind === "text") {
      const [x, y] = P(i.x, i.y, 0);
      return `<text class="word" x="${R(x)}" y="${R(y + 6)}">${esc(i.label || "")}</text>`;
    }
    if (i.kind !== "table") return "";
    const [w, h] = sizeOf(i);
    const turn = rad(i.rot || 0);
    const hy = (Math.abs(w * Math.sin(turn)) + Math.abs(h * Math.cos(turn))) / 2;
    const seats = seatsOf(i, plan).sort((a, b) => a.y - b.y);
    const chairs = (list) => list.map((s) => bentwood(P, s)).join("");
    const plate = { x: i.x, y: i.y + hy * 0.74 };
    const [px, py] = P(plate.x, plate.y, 79);
    const pw = Math.max(30, 14 + i.name.length * 12);
    const [hx, lampY] = P(i.x, i.y, 121);
    // a cup for every guest who rated (FloorScene.jsx shows them), beside the number, never under it
    const cups = seatsOf(i, { items: [] }).map((s, k) => {
      let x = s.x - 34 * Math.cos(rad(s.a));
      const y = s.y - 34 * Math.sin(rad(s.a));
      if (Math.abs(x - plate.x) < pw / 2 + 11 && Math.abs(y - plate.y) < 24) x = plate.x + (k % 2 ? 1 : -1) * (pw / 2 + 13);
      return { y, s: `<g class="cup" data-i="${k}">${drum(P, x, y, 7, 77, 9, 78.5, "por", "por-t")}${drum(P, x, y, 4.4, 78.5, 6.4, 86, "mug", "mug-t")}${flat(P, circle(x, y, 5, 16), 86, "brew")}</g>` };
    }).sort((a, b) => a.y - b.y);
    const some = (f) => cups.filter(f).map((c) => c.s).join("");
    return tableTag(
      i,
      `${flat(P, topOf({ ...i, x: i.x + 8, y: i.y + 10 }, 14), 0, "shade")}<g clip-path="url(#ground)">${auraOf(P, i, 122, (i.rot || 0) % 90)}</g>${chairs(seats.filter((s) => s.y < i.y - 1))}${legsOf(i).map(([x, y]) => drum(P, x, y, 23, 0, 21, 3, "ped", "ped-t") + drum(P, x, y, 4.6, 3, 4.6, 73, "ped")).join("")}${solid(P, topOf(i, -1), 72, topOf(i), 77, "tt-side", "tt")}${flat(P, topOf(i), 77, "vein")}${flat(P, topOf(i), 77, "pool")}${flat(P, topOf(i), 77, "edge")}<circle class="haze" cx="${R(hx)}" cy="${R(lampY)}" r="112"/>${some((c) => c.y < i.y)}${lamp(i)}${some((c) => c.y >= i.y)}<g class="plate" transform="translate(${R(px)} ${R(py)})"><rect x="${-pw / 2}" y="-13" width="${pw}" height="25" rx="5"/><text class="tb-num" y="6.5" font-size="${i.name.length > 6 ? 14 : 19}">${esc(i.name)}</text></g>${chairs(seats.filter((s) => s.y >= i.y - 1))}${pill(P(i.x, i.y, 0)[0], P(i.x, i.y, 188)[1], 1)}`
    );
  };

  const mass = (x0, x1) => flat(P, [[x0, 0], [x1, 0], [x1, H], [x0, H]], HIGH, "mass");
  const yard = () => {
    const roofs = [];
    const outside = street(-STREET, W + STREET, roofs);
    const near = roofs.filter((q) => q[1] > W * 0.2 && q[1] < W * 0.8);
    const far = `${quad([-STREET, -D], [W + STREET, -D], 0, HIGH, "sky")}${sol(wide, near)}${outside}`;
    return `${far}${paving(P, plan, STREET)}<path class="dusk" d="${path([P(-STREET, -D, HIGH), P(W + STREET, -D, HIGH), P(W + STREET, 0, 0), P(-STREET, 0, 0)])}"/>${strings(P, plan)}${hedge(P, plan, "far")}${hedge(P, plan, "left")}${hedge(P, plan, "right")}${sorted(P, plan, draw, isOut)}${mass(-STREET, 0)}${mass(W, W + STREET)}`;
  };
  const [x0, bottom] = P(0, H, 0);
  const [x1] = P(W, H, 0);
  const top = P(W / 2, -D, D ? 250 : HIGH)[1];
  const room = D ? path([[x0 - STREET, top], [x1 + STREET, top], [x1 + STREET, bottom + 20], [x0 - STREET, bottom + 20]]) : roomShape(P, W, H, HIGH);
  const frame = framed(x0 - 34, top, x1 - x0 + 68, bottom - top + 16);
  const across = (id, ...stops) => `<linearGradient id="${id}">${stops.map(([o, c]) => `<stop offset="${o}" style="stop-color:${c}"/>`).join("")}</linearGradient>`;
  const down = (id, ...stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1" ${id === "wash" ? frame : ""}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" style="stop-color:${c};stop-opacity:${a}"/>`).join("")}</linearGradient>`;
  const soft = (id, ...stops) => `<radialGradient id="${id}"${id === "vig" ? ` cx=".5" cy=".5" r=".72" ${frame}` : ""}>${stops.map(([o, c, a]) => `<stop offset="${o}" style="stop-color:${c};stop-opacity:${a}"/>`).join("")}</radialGradient>`;
  const glow = (m) => `<radialGradient id="cp-${m}"><stop offset="0" style="stop-color:var(--l-${m});stop-opacity:1"/><stop offset=".34" style="stop-color:var(--g-${m});stop-opacity:.86"/><stop offset="1" style="stop-color:var(--g-${m});stop-opacity:.2"/></radialGradient><linearGradient id="cs-${m}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--g-${m})"/><stop offset=".5" style="stop-color:var(--l-${m})"/><stop offset="1" style="stop-color:#fff"/></linearGradient>`;
  return {
    box: [x0 - 34, top + 6, x1 - x0 + 68, bottom - top + 8],
    body: `<defs>${ground(P, W, H)}${moodGlow("ca")}${MOODS.map(glow).join("")}
${across("porcelain", [0, "var(--po1)"], [0.34, "var(--po2)"], [0.62, "var(--po3)"], [1, "var(--po4)"])}${across("resting", [0, "var(--re1)"], [0.36, "var(--re2)"], [0.64, "var(--re3)"], [1, "var(--re4)"])}${across("brassy", [0, "var(--br1)"], [0.4, "var(--br2)"], [1, "var(--br3)"])}${across("terra", [0, "var(--te1)"], [0.4, "var(--te2)"], [1, "var(--te3)"])}${across("beech", [0, "var(--be1)"], [0.45, "var(--be2)"], [1, "var(--be3)"])}
${across("porcelain-lit", [0, "#a8957a"], [0.34, "#f6efe2"], [0.62, "#e2d5bf"], [1, "#98856b"])}${across("brassy-lit", [0, "#6f4d20"], [0.4, "#e9c67f"], [1, "#6b491d"])}
${down("daysky", [0, "var(--sky1)"], [0.6, "var(--sky2)"], [1, "var(--sky3)"])}${down("latte", [0, "var(--pl1)"], [1, "var(--pl2)"])}${down("sunny", [0, "#fff0c9", 0.52], [1, "#ffe9b8", 0.2])}${down("walnut", [0, "var(--fl1)"], [1, "var(--fl2)"])}
${down("lowbeam", [0, "#ffb98a", 0.66], [0.55, "#ff9d6e", 0.3], [1, "#ff8d63", 0])}${down("wash", [0, "#ff8a4e", 0.3], [0.6, "#ff7a4a", 0.06], [1, "#ff7a4a", 0])}${soft("halo", [0, "#ffb35c", 0.95], [0.3, "#ffb35c", 0.5], [1, "#ffb35c", 0])}${soft("shine", [0, "#ffd79a", 0.85], [0.25, "#ffc878", 0.32], [1, "#ffc878", 0])}${soft("wallglow", [0, "#ffd596", 0.8], [0.5, "#ffc37c", 0.34], [1, "#ffbd70", 0])}${soft("barspill", [0, "#ffcf90", 0.62], [0.55, "#ffbe74", 0.26], [1, "#ffb566", 0])}${soft("vig", [0.55, "#0a0705", 0], [1, "#0a0705", 0.62])}</defs>
${D ? yard() : back}${side("left")}${side("right")}
${flat(P, [[0, 0], [W, 0], [W, H], [0, H]], 0, "floor")}${strips}<path class="tiles" d="${joints}"/><g class="sunny-day">${D ? "" : sun(0.5, 1.32, [[16, 208], [220, 262]])}</g><g class="sunny-low">${D ? "" : sun(0.62, 2.7, [[16, 284]])}</g>
${D ? between(P, plan, "w") : ""}${sorted(P, plan, draw, within(plan))}<path class="wash" d="${room}" fill="url(#wash)"/><path class="vig${D ? " open" : ""}" d="${room}" fill="url(#vig)"/>`,
  };
}

const DRAW = { plan: drawPlan, model: drawModel, lamps: drawLamps, cafe: drawCafe };
export const drawFloor = (design, floor) => DRAW[design]({ ...floor, items: floor.items.filter((i) => !isHidden(floor, i)) });
