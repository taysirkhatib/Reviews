// A BRANCH'S FLOOR, as it is saved (site_settings "floor:<branch id>"): the room and what stands in it, in centimetres.
//   { w, h, out: { on, d, wall }, rules: { join, off, stay }, items }
//   out     the outdoor area, d deep, behind the top wall: what stands there has a y below 0. wall: "low" | "glass". Off: its
//           tables are kept, with their QR codes, but not shown. A floor that never had one has no `out`
//   rules   join: guests who rate within so many minutes of each other are averaged; off: minutes until a table is neutral
//           again; stay: it stays lit until new guests rate instead
//   items   { id, kind, x, y, rot, … }, x and y their middle. A table: { name, shape, seats, code (in its QR code) }; anything
//           else: { w, h }, and a counter or a label its word
export const R = (n) => Math.round(n * 10) / 10;
export const rad = (a) => (a * Math.PI) / 180;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ── tables: how many seats each shape can have, and its size for them ──
export const SEATS = { round: [2, 3, 4, 5, 6, 8], square: [2, 4], long: [4, 6, 8, 10] };
const ROUND = { 2: 86, 3: 98, 4: 114, 5: 130, 6: 148, 8: 182 };
const LONG = { 4: 126, 6: 196, 8: 252, 10: 322 };
export function sizeOf({ shape, seats }) {
  if (shape === "round") return [ROUND[seats], ROUND[seats]];
  if (shape === "square") return seats === 2 ? [78, 78] : [94, 94];
  return [LONG[seats], 88];
}
export const nearestSeats = (shape, seats) => SEATS[shape].reduce((a, n) => (Math.abs(n - seats) < Math.abs(a - seats) ? n : a));
// (a door or a window of the room's own wall stands at -8)
export const isOut = (i) => i.y < (i.kind === "door" || i.kind === "window" ? -20 : 0);
export const isHidden = (floor, i) => floor.out?.on === false && isOut(i);
export const tablesOf = (floor) => floor.items.filter((i) => i.kind === "table" && !isHidden(floor, i));
// "Table 5", or as the shop calls it (private.table_title in supabase/migrations/008_tables.sql says the same)
export const titleOf = ({ name }) => (/^\d+$/.test(name.trim()) ? `Table ${name.trim()}` : name.trim() || "Table");

// a point as the thing sees it: from its middle, along its own sides
export function local(item, p) {
  const c = Math.cos(rad(-(item.rot || 0)));
  const s = Math.sin(rad(-(item.rot || 0)));
  const dx = p.x - item.x;
  const dy = p.y - item.y;
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

// ── the saved floor made safe ──
export const NAME_MAX = 14;
export const WORD_MAX = 18;
export const ITEMS_MAX = 400; // (save_floor in 008_tables.sql has the same)
export const WIDE = [500, 3000];
export const DEEP = [400, 3000];
export const OUT_DEEP = [200, 800];
const KINDS = ["wall", "counter", "sofa", "door", "window", "plant", "text"];
const CODE = /^[a-z0-9]{4,12}$/;
const num = (v, a, b, fallback) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : fallback);
const word = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

export function readFloor(saved) {
  if (!Array.isArray(saved?.items)) return null;
  const w = num(saved.w, ...WIDE, 1000);
  const h = num(saved.h, ...DEEP, 700);
  const join = Math.round(num(saved.rules?.join, 1, 60, 5));
  const out = saved.out && { on: saved.out.on === true, d: num(saved.out.d, ...OUT_DEEP, 330), wall: saved.out.wall === "glass" ? "glass" : "low" };
  const ids = new Set();
  const codes = new Set();
  const items = [];
  for (const i of saved.items.slice(0, ITEMS_MAX)) {
    if (!i || typeof i.id !== "string" || ids.has(i.id)) continue;
    const at = { id: i.id, kind: i.kind, x: num(i.x, -50, w + 50, w / 2), y: num(i.y, out ? -out.d : -50, h + 50, h / 2), rot: num(i.rot, 0, 360, 0) };
    if (i.kind === "table") {
      if (!SEATS[i.shape] || !CODE.test(i.code) || codes.has(i.code)) continue;
      codes.add(i.code);
      items.push({ ...at, name: word(i.name, NAME_MAX), shape: i.shape, seats: nearestSeats(i.shape, num(i.seats, 2, 10, 4)), code: i.code });
    } else if (KINDS.includes(i.kind)) {
      const size = { w: num(i.w, 14, 3000, 100), h: num(i.h, 14, 3000, 60) };
      items.push({ ...at, ...size, ...(["counter", "text"].includes(i.kind) && { label: word(i.label, WORD_MAX) }) });
    } else continue;
    ids.add(i.id);
  }
  return { w, h, ...(out && { out }), rules: { join, off: Math.round(num(saved.rules?.off, join, 60, Math.max(join, 10))), stay: saved.rules?.stay === true }, items };
}

// where a branch without a floor starts: an empty room with a window and a door
export const newFloor = () => ({
  w: 1000,
  h: 700,
  rules: { join: 5, off: 10, stay: false },
  items: [
    { id: "window1", kind: "window", x: 500, y: -8, w: 420, h: 16, rot: 0 },
    { id: "door1", kind: "door", x: 820, y: 708, w: 110, h: 16, rot: 180 },
  ],
});

// ── moods: what a table shows ──
export const moodOf = (avg) => (avg >= 3.5 ? "happy" : avg >= 2.5 ? "okay" : "unhappy"); // the rounded average: 4 or 5, 3, 1 or 2
const mean = (list) => list.reduce((sum, r) => sum + r.score, 0) / list.length;
const NONE = { mood: "none", k: 0, avg: 0, n: 0, marks: [] };

// Live: Map(table id → { mood, k (how fresh, 1 to 0), avg, n, marks (each guest's mood), group (the ratings, oldest first), at }).
// A table that is neutral again keeps its last guests in `last`. ratings: { code, at (ms), score }, newest first.
export function liveStates(floor, ratings, now) {
  const { join, off, stay } = floor.rules;
  const by = new Map();
  const whole = new Set();
  for (const r of ratings) {
    const group = by.get(r.code);
    if (!group) by.set(r.code, [r]);
    // the guests who sat together: each within `join` minutes of the one after
    else if (!whole.has(group) && group[0].at - r.at <= join * 60000) group.unshift(r);
    else whole.add(group);
  }
  return new Map(
    tablesOf(floor).map((t) => {
      const group = by.get(t.code);
      if (!group) return [t.id, NONE];
      const at = group[group.length - 1].at;
      const age = Math.max(0, now - at) / 60000;
      if (!stay && age >= off) return [t.id, { ...NONE, last: group, at }];
      const avg = mean(group);
      return [t.id, { mood: moodOf(avg), k: stay ? 1 : 1 - age / off, avg, n: group.length, marks: group.map((r) => moodOf(r.score)), group, at, left: stay ? null : Math.max(1, Math.ceil(off - age)) }];
    })
  );
}

// The last 7 days: every table in the colour of its average. week: [{ code, n, sum, answers }]
export function weekStates(floor, week) {
  const by = new Map(week.map((w) => [w.code, w]));
  return new Map(
    tablesOf(floor).map((t) => {
      const w = by.get(t.code);
      const avg = w?.answers ? w.sum / w.answers : 0;
      return [t.id, avg ? { ...NONE, mood: moodOf(avg), k: 1, avg, n: w.n } : NONE];
    })
  );
}
