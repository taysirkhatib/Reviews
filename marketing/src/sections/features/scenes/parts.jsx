// WHAT THE SIX SCENES SHARE: the floor they stand on, and the things that appear in more than one of them.
// Every drawing uses the same measure: the floor line is 370 px down.
import "./scenes.css";
import { archPath } from "../../../ui/drawing.jsx";
import Stars from "../../../ui/Stars.jsx";

const FLOOR = 370;

// 40 px of a drawing hang below the floor line: shadows, the light of a door, a doormat
export function Drawing({ width, children }) {
  return (
    <svg width={width} height="450" viewBox={`0 -40 ${width} 450`} aria-hidden="true">
      {children}
    </svg>
  );
}

// An arch around x, `half` wide on each side; its curve starts at `spring`
export const arch = (x, half, spring) => archPath(x, half, spring, FLOOR);

// A stone arch in the wall, with fine rings around it and a keystone (from its top to its bottom).
// The children are what is seen through it.
export function StoneArch({ x, half, spring, keystone: [top, bottom], children }) {
  return (
    <>
      <g fill="none" stroke="var(--brand-soft)" strokeWidth="1.2">
        <path d={arch(x, half + 18, spring)} opacity=".6" />
        <path d={arch(x, half + 38, spring)} opacity=".36" />
        <path className="wide-only" d={arch(x, half + 60, spring)} opacity=".2" />
      </g>
      <path d={arch(x, half, spring)} fill="url(#paint-stone)" stroke="var(--stone-line)" strokeWidth="1.5" />
      <path d={arch(x, half - 10, spring)} fill="none" stroke="var(--white)" strokeWidth="2" />
      {children}
      <path d={`M${x - 20} ${top}h40L${x + 12} ${bottom}h-24z`} fill="url(#paint-stone)" stroke="var(--stone-line)" strokeWidth="1.2" />
    </>
  );
}

const ROOFS = {
  flat: (x, width, top) => `M${x - 4} ${top - 5}h${width + 8}v7h${-width - 8}z`,
  gable: (x, width, top) => `M${x - 5} ${top}L${x + width / 2} ${top - width * 0.36}L${x + width + 5} ${top}z`,
  dome: (x, width, top) => `M${x + 6} ${top}a${width / 2 - 6} ${width / 2 - 6} 0 0 1 ${width - 12} 0zM${x + width / 2 - 1.5} ${top - width / 2 - 6}h3v14h-3z`,
  steps: (x, width, top) => `M${x + width / 5} ${top - 12}h${width * 0.6}v13h${-width * 0.6}zM${x + width * 0.36} ${top - 22}h${width * 0.28}v12h${-width * 0.28}z`,
};

// A row of houses. list: [left, width, top, roof]; `lit` of every ten windows have their light on
export function Houses({ list, wall, light, lit }) {
  const on = [];
  const off = [];
  list.forEach(([x, width, top], house) => {
    const columns = Math.floor((width - 10) / 17);
    const first = x + (width - columns * 17 + 7) / 2;
    for (let row = 0; top + 34 + row * 28 < FLOOR; row++) {
      for (let column = 0; column < columns; column++) {
        const windows = (column * 7 + row * 5 + house * 3) % 10 < lit ? on : off;
        windows.push(`M${first + column * 17} ${top + 30 + row * 28}v-12a5 5 0 0 1 10 0v12z`);
      }
    }
  });
  return (
    <>
      <path fill={wall} d={list.map(([x, width, top, roof]) => `M${x} ${FLOOR}V${top}h${width}V${FLOOR}z${ROOFS[roof](x, width, top)}`).join("")} />
      <path fill={light} d={on.join("")} />
      <path fill={light} d={off.join("")} opacity=".2" />
    </>
  );
}

// Five small stars, the first ones gold
export function Rating({ count, size }) {
  return (
    <span className="rating" role="img" aria-label={`${count} out of 5 stars`}>
      <Stars count={count} size={size} />
      {count < 5 && (
        <i>
          <Stars count={5 - count} size={size} />
        </i>
      )}
    </span>
  );
}
