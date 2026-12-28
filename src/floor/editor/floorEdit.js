import { SEATS, clamp, isOut, local, nearestSeats, rad, sizeOf, tablesOf, R, WIDE, DEEP, OUT_DEEP } from "../floor";

// DRAWING THE FLOOR: what the editor (FloorEditor.jsx) does to it. Each function changes the floor it is given, which is always
// a copy; what is in a floor is explained in src/floor/floor.js.
export const copyOf = (value) => JSON.parse(JSON.stringify(value));
export const find = (floor, id) => floor.items.find((i) => i.id === id) || null;
export const isTable = (kind) => kind in SEATS;
export const inWall = (item) => item.kind === "door" || item.kind === "window";
const isBlock = (item) => item.kind === "counter" || item.kind === "sofa"; // it has a depth of its own
const snap = (v) => Math.round(v / 10) * 10;
const near = 14; // a table this close to another's line jumps onto it

const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";
function newCode(floor) {
  const used = new Set(floor.items.map((i) => i.code));
  for (;;) {
    const code = [...crypto.getRandomValues(new Uint32Array(5))].map((n) => LETTERS[n % LETTERS.length]).join("");
    if (!used.has(code)) return code;
  }
}
const newId = () => `i${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
function nextNumber(floor) {
  const used = new Set(floor.items.map((i) => i.name?.trim()));
  let n = 1;
  while (used.has(String(n))) n++;
  return String(n);
}

// doors and windows always sit in a wall: the nearest one
export function intoWall(floor, item, p) {
  const { w: W, h: H } = floor;
  const half = item.w / 2;
  const along = (v, length) => snap(clamp(v, Math.min(half, length / 2), Math.max(length - half, length / 2)));
  const spots = [
    { x: along(p.x, W), y: -8, rot: 0, d: Math.abs(p.y) },
    { x: along(p.x, W), y: H + 8, rot: 180, d: Math.abs(H - p.y) },
    { x: -8, y: along(p.y, H), rot: 270, d: Math.abs(p.x) },
    { x: W + 8, y: along(p.y, H), rot: 90, d: Math.abs(W - p.x) },
  ];
  for (const wall of floor.items.filter((i) => i.kind === "wall")) {
    const q = local(wall, p);
    const u = clamp(q.x, Math.min(0, half - wall.w / 2), Math.max(0, wall.w / 2 - half));
    const a = rad(wall.rot);
    spots.push({ x: wall.x + u * Math.cos(a), y: wall.y + u * Math.sin(a), rot: wall.rot, d: Math.hypot(q.x - u, q.y) });
  }
  const best = spots.reduce((a, b) => (b.d < a.d ? b : a));
  Object.assign(item, { x: Math.round(best.x), y: Math.round(best.y), rot: best.rot });
}

// With an outdoor area nothing stands in the wall between: it stays on its side of it, a table with room for its chairs
const topEdge = (floor) => (floor.out?.on ? 70 - floor.out.d : 20);
function offWall(floor, item, outside) {
  if (!floor.out?.on) return;
  const [w, h] = item.kind === "table" ? sizeOf(item) : [item.w, item.h];
  const a = item.shape === "round" ? 0 : rad(item.rot);
  const half = (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) / 2;
  const gap = Math.ceil((half + ({ table: 22, wall: 0 }[item.kind] ?? 8)) / 10) * 10;
  item.y = outside ? Math.min(item.y, -Math.min(gap, floor.out.d / 2)) : Math.max(item.y, Math.min(gap, floor.h / 2));
}

// Puts something down at a point: on the grid, or in line with another table. → the lines to show: [{ x } | { y }]
export function place(floor, item, p) {
  if (inWall(item)) {
    intoWall(floor, item, p);
    return [];
  }
  const lines = [];
  item.x = snap(clamp(p.x, 20, floor.w - 20));
  item.y = snap(clamp(p.y, topEdge(floor), floor.h - 20));
  offWall(floor, item, p.y < 0);
  if (item.kind === "table") {
    const others = tablesOf(floor).filter((t) => t !== item);
    for (const side of ["x", "y"]) {
      const line = others.map((t) => t[side]).reduce((a, v) => (a === null || Math.abs(v - p[side]) < Math.abs(a - p[side]) ? v : a), null);
      if (line === null || Math.abs(line - p[side]) >= near) continue;
      item[side] = line;
      lines.push({ [side]: line });
    }
  }
  return lines;
}

const SIZES = {
  wall: { w: 200, h: 14 },
  counter: { w: 240, h: 76, label: "Counter" },
  sofa: { w: 240, h: 58 },
  door: { w: 100, h: 16 },
  window: { w: 220, h: 16 },
  plant: { w: 70, h: 70 },
  text: { w: 110, h: 30, label: "Terrace" },
};

// the emptiest spot in the room or outside, for something added with a tap
function freeSpot({ w: W, h, out, items }, outside = false) {
  const [top, H] = outside ? [-out.d, 0] : [0, h];
  const things = items.filter((i) => !inWall(i)).map((i) => ({ i, size: i.kind === "table" ? sizeOf(i) : [i.w, i.h], room: { table: 45, text: 110 }[i.kind] || 0 }));
  let best = { x: W / 2, y: (top + H) / 2, d: -Infinity };
  for (let y = top + 120; y <= H - 110; y += 30) {
    for (let x = 120; x <= W - 110; x += 30) {
      let d = Math.min(160, x - 20, W - x - 20, y - top - 20, H - y - 20);
      for (const { i, size, room } of things) {
        const q = local(i, { x, y });
        d = Math.min(d, Math.hypot(Math.max(0, Math.abs(q.x) - size[0] / 2), Math.max(0, Math.abs(q.y) - size[1] / 2)) - room);
      }
      if (d > best.d) best = { x, y, d };
    }
  }
  return best;
}

// Adds a table (kind = its shape) or anything else, at a point or where there is room. → the new item
export function add(floor, kind, p) {
  const at = { id: newId(), x: 0, y: 0, rot: 0 };
  const item = isTable(kind)
    ? { ...at, kind: "table", name: nextNumber(floor), shape: kind, seats: kind === "long" ? 6 : 4, code: newCode(floor) }
    : { ...at, kind, ...SIZES[kind] };
  place(floor, item, p || (inWall(item) ? { x: floor.w * (0.3 + Math.random() * 0.4), y: floor.h - 5 } : freeSpot(floor)));
  floor.items.push(item);
  return item;
}

export function duplicate(floor, item) {
  const twin = { ...item, id: newId(), ...(item.kind === "table" && { name: nextNumber(floor), code: newCode(floor) }) };
  place(floor, twin, item.kind === "table" ? freeSpot(floor, isOut(item)) : { x: item.x + 60, y: item.y + 60 });
  floor.items.push(twin);
  return twin;
}

// to the other side of the wall between the room and the outdoor area
export const moveOver = (floor, item) => void place(floor, item, freeSpot({ ...floor, items: floor.items.filter((i) => i !== item) }, !isOut(item)));

export function turn(item) {
  if (item.kind === "door") item.rot = (item.rot + 180) % 360;
  else if (item.kind !== "window") item.rot = (item.rot + 45) % 360;
}

export function reshape(table, shape) {
  table.shape = shape;
  table.seats = nearestSeats(shape, table.seats);
}

// a wall drawn from one point to another, straight or at 45 degrees
export function startWall(floor, p) {
  const wall = { id: newId(), kind: "wall", x: snap(p.x), y: snap(p.y), w: 14, h: 14, rot: 0 };
  floor.items.push(wall);
  return wall;
}
export function stretchWall(wall, from, to) {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * 45;
  const [c, s] = [Math.cos(rad(angle)), Math.sin(rad(angle))];
  const w = Math.max(14, snap(Math.abs(dx * c + dy * s)));
  Object.assign(wall, { w, rot: (angle + 360) % 180, x: R(from.x + (c * w) / 2), y: R(from.y + (s * w) / 2) });
}

// pulled at its corner: `was` = the item before, from / to = the points of the pointer
export function resize(floor, item, was, from, to) {
  const a = rad(was.rot);
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const u = dx * Math.cos(a) + dy * Math.sin(a);
  const v = -dx * Math.sin(a) + dy * Math.cos(a);
  const w = clamp(snap(was.w + u), 40, 2000);
  const h = isBlock(was) ? clamp(snap(was.h + v), 40, 900) : was.h;
  const [mx, my] = [(w - was.w) / 2, (h - was.h) / 2]; // the opposite corner stays
  Object.assign(item, { w, h, x: R(was.x + mx * Math.cos(a) - my * Math.sin(a)), y: R(was.y + mx * Math.sin(a) + my * Math.cos(a)) });
  if (inWall(item)) intoWall(floor, item, item);
}

// with the arrow keys
export function nudge(floor, item, dx, dy) {
  const was = item.y;
  item.x = clamp(item.x + dx, 20, floor.w - 20);
  item.y = clamp(item.y + dy, topEdge(floor), floor.h - 20);
  if (inWall(item)) return intoWall(floor, item, item);
  offWall(floor, item, was < 0);
  if (item.y === was && was * dy < 0) offWall(floor, item, was > 0); // it stood at the wall between: through it
  return undefined;
}

export const lengthOf = (item) => (isBlock(item) ? Math.max(item.w, item.h) : item.w);

// One step on a − / + button: the floor's size, how deep it is outside, the rules of the glow, a table's seats, a thing's length
export function step(floor, item, key, by) {
  const { rules } = floor;
  if (key === "w" || key === "h") {
    floor[key] = clamp(floor[key] + by * 50, ...(key === "w" ? WIDE : DEEP));
    for (const i of floor.items) {
      if (inWall(i)) intoWall(floor, i, i);
      else Object.assign(i, { x: Math.min(i.x, floor.w - 30), y: Math.min(i.y, floor.h - 30) });
    }
  }
  if (key === "out") {
    floor.out.d = clamp(floor.out.d + by * 30, ...OUT_DEEP);
    for (const i of floor.items) if (isOut(i)) i.y = Math.max(i.y, topEdge(floor));
  }
  if (key === "join") rules.join = clamp(rules.join + by, 1, rules.stay ? 30 : rules.off);
  if (key === "off") rules.off = clamp(rules.off + by, rules.join, 60);
  if (key === "seats") {
    const list = SEATS[item.shape];
    item.seats = list[clamp(list.indexOf(item.seats) + by, 0, list.length - 1)];
  }
  if (key === "length") {
    const side = isBlock(item) && item.h > item.w ? "h" : "w";
    item[side] = clamp(item[side] + by * 20, 40, 2000);
    if (inWall(item)) intoWall(floor, item, item);
  }
}
