// AN EXAMPLE ROOM for the preview of a shop's Tables page, until one of its branches has drawn its own floor, and example
// ratings so its lamps are lit. Neither is ever saved.
import { liveStates, tablesOf } from "../../src/floor/floor";

const table = (name, shape, seats, x, y) => ({ id: `t${name}`, kind: "table", name: String(name), shape, seats, x, y, rot: 0, code: `table${name}` });
export const EXAMPLE_FLOOR = {
  w: 1000,
  h: 640,
  rules: { join: 5, off: 10, stay: false },
  items: [
    { id: "window1", kind: "window", x: 260, y: -8, w: 320, h: 16, rot: 0 },
    { id: "window2", kind: "window", x: 700, y: -8, w: 320, h: 16, rot: 0 },
    { id: "door1", kind: "door", x: 860, y: 648, w: 110, h: 16, rot: 180 },
    { id: "counter1", kind: "counter", x: 220, y: 575, w: 330, h: 76, rot: 0, label: "Bar" },
    { id: "plant1", kind: "plant", x: 945, y: 60, w: 60, h: 60, rot: 0 },
    table(1, "round", 4, 160, 150),
    table(2, "round", 4, 420, 150),
    table(3, "long", 6, 730, 150),
    table(4, "square", 2, 140, 370),
    table(5, "round", 5, 420, 370),
    table(6, "square", 4, 680, 390),
    table(7, "round", 2, 880, 390),
  ],
};

// every third table or so has guests who rated a moment ago
const SCORES = [5, 0, 3, 0, 1.7, 4.6, 0];
export function exampleStates(floor) {
  const now = 1e12;
  const ratings = tablesOf(floor).map((t, i) => ({ code: t.code, at: now - 60000 * (i % 3), score: SCORES[i % SCORES.length] }));
  return liveStates(floor, ratings.filter((r) => r.score), now);
}
