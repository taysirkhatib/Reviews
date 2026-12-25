// WHAT THE SCENES SHARE: the floor they stand on, their paints, and the things that appear in more than one of them.
// Every drawing uses the same measure: the floor line is 370 px down.
import "./scenes.css";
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

// A colour that changes from top to bottom, or from left to right. stops: [where, colour from palette.css]
export function Paint({ id, across, stops }) {
  return (
    <linearGradient id={id} x2={across ? 1 : 0} y2={across ? 0 : 1}>
      {stops.map(([offset, color]) => (
        <stop key={offset} offset={offset} stopColor={`var(--${color})`} />
      ))}
    </linearGradient>
  );
}

// The paints that several scenes use, once per page
export function SharedPaints() {
  return (
    <svg className="paints" width="0" height="0" aria-hidden="true">
      <Paint id="paint-stone" stops={[[0, "white"], [1, "stone-dark"]]} />
      <Paint id="paint-china" across stops={[[0, "white"], [0.55, "sand"], [1, "stone-line"]]} />
      <radialGradient id="paint-coffee" cx=".45" cy=".4" r=".7">
        <stop offset="0" stopColor="var(--brand-soft)" />
        <stop offset="1" stopColor="var(--brand-dark)" />
      </radialGradient>
      <radialGradient id="paint-glow">
        <stop offset="0" stopColor="var(--lamp)" stopOpacity=".95" />
        <stop offset="1" stopColor="var(--lamp)" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="paint-shade">
        <stop offset="0" stopColor="var(--ink)" stopOpacity=".34" />
        <stop offset="1" stopColor="var(--ink)" stopOpacity="0" />
      </radialGradient>
    </svg>
  );
}

// The shadow of something that stands on the floor
export const Shade = ({ x, rx, ry, y = FLOOR + 6 }) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="url(#paint-shade)" />;

// An arch around x, `half` wide on each side; its curve starts at `spring`
export const arch = (x, half, spring) => `M${x - half} ${FLOOR}V${spring}a${half} ${half} 0 0 1 ${2 * half} 0V${FLOOR}`;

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

export const STEAM = "M-9 0c-7-9 7-14 0-24M9 2c-7-9 7-14 0-26";

// A cappuccino; x and y are the middle of its saucer
export function Cup({ x, y }) {
  return (
    <g transform={`translate(${x} ${y}) scale(.862)`}>
      <ellipse cx="6" cy="6" rx="64" ry="12" fill="var(--ink)" opacity=".2" />
      <ellipse rx="60" ry="13" fill="var(--white)" />
      <ellipse cy="-3" rx="60" ry="13" fill="url(#paint-china)" />
      <ellipse cy="-5" rx="36" ry="7" fill="var(--stone-line)" />
      <path d="M38-42c26-6 34 24-4 30" fill="none" stroke="var(--line-strong)" strokeWidth="8" strokeLinecap="round" />
      <path d="M-43-52h86c0 30-14 48-43 48s-43-18-43-48z" fill="url(#paint-china)" />
      <ellipse cy="-52" rx="43" ry="10" fill="var(--white)" />
      <ellipse cy="-51" rx="37" ry="7.5" fill="url(#paint-coffee)" />
      <path d="M0-45.5c-11-3.5-13-7-8.5-8.5 3.5-1 7 .5 8.5 2 1.5-1.5 5-3 8.5-2 4.5 1.5 2.5 5-8.5 8.5z" fill="var(--tint)" />
      <g fill="none" stroke="var(--white)" strokeWidth="4" strokeLinecap="round" opacity=".8">
        <path className="steam" d="M-12-68c-8-12 8-18 0-32" />
        <path className="steam late" d="M11-70c-8-12 8-18 0-34" />
      </g>
    </g>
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
