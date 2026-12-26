// WHAT THE DRAWINGS SHARE: paints, shadows, light, and the things that stand in more than one picture.
// Colours are names from styles/palette.css.
import "./drawing.css";
import { PATHS } from "./icons.js";
import { QR_CORNERS, QR_DOTS } from "./qr.js";

// A colour that changes from top to bottom, or from left to right. stops: [where, colour, opacity]
export function Paint({ id, across, stops }) {
  return (
    <linearGradient id={id} x2={across ? 1 : 0} y2={across ? 0 : 1}>
      {stops.map(([offset, color, opacity]) => (
        <stop key={offset} offset={offset} stopColor={`var(--${color})`} stopOpacity={opacity} />
      ))}
    </linearGradient>
  );
}

// The paints that several drawings use, once per page
export function SharedPaints() {
  return (
    <svg className="paints" width="0" height="0" aria-hidden="true">
      <Paint id="paint-stone" stops={[[0, "white"], [1, "stone-dark"]]} />
      <Paint id="paint-china" across stops={[[0, "white"], [0.55, "sand"], [1, "stone-line"]]} />
      <Paint id="paint-copper" stops={[[0, "copper"], [1, "brand"]]} />
      <Paint id="paint-wood" stops={[[0, "wood-6"], [1, "wood-4"]]} />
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
export const Shade = ({ x, y, rx, ry }) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="url(#paint-shade)" />;

// An arch around x, `half` wide on each side: it stands on `foot`, and its curve starts at `spring`
export const archPath = (x, half, spring, foot) => `M${x - half} ${foot}V${spring}a${half} ${half} 0 0 1 ${2 * half} 0V${foot}`;

// x and y: the top left corner
export const Star = ({ x, y, size, color = "gold" }) => (
  <path transform={`translate(${x} ${y}) scale(${size / 24})`} d={PATHS.star} fill={`var(--${color})`} />
);

// A code to scan, for the picture only (qr.js)
export const QrCode = ({ x, y, size }) => (
  <g transform={`translate(${x} ${y}) scale(${size / 21})`} fill="var(--ink)">
    <path fillRule="evenodd" d={QR_CORNERS} />
    <path d={QR_DOTS} />
  </g>
);

export const Steam = ({ x, y, size = 1, color = "white" }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path
      className="steam"
      d="M-9 0c-7-9 7-14 0-24M9 2c-7-9 7-14 0-26"
      fill="none"
      stroke={`var(--${color})`}
      strokeWidth="4"
      strokeLinecap="round"
    />
  </g>
);

// A cappuccino; x and y are the middle of its saucer. steam: its colour, or false when there is none
export function Cup({ x, y, size = 0.862, steam = "white" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <ellipse cx="6" cy="6" rx="64" ry="12" fill="var(--ink)" opacity=".2" />
      <ellipse rx="60" ry="13" fill="var(--white)" />
      <ellipse cy="-3" rx="60" ry="13" fill="url(#paint-china)" />
      <ellipse cy="-5" rx="36" ry="7" fill="var(--stone-line)" />
      <path d="M38-42c26-6 34 24-4 30" fill="none" stroke="var(--line-strong)" strokeWidth="8" strokeLinecap="round" />
      <path d="M-43-52h86c0 30-14 48-43 48s-43-18-43-48z" fill="url(#paint-china)" />
      <ellipse cy="-52" rx="43" ry="10" fill="var(--white)" />
      <ellipse cy="-51" rx="37" ry="7.5" fill="url(#paint-coffee)" />
      <path d="M0-45.5c-11-3.5-13-7-8.5-8.5 3.5-1 7 .5 8.5 2 1.5-1.5 5-3 8.5-2 4.5 1.5 2.5 5-8.5 8.5z" fill="var(--tint)" />
      {steam && (
        <g fill="none" stroke={`var(--${steam})`} strokeWidth="4" strokeLinecap="round" opacity=".8">
          <path className="steam" d="M-12-68c-8-12 8-18 0-32" />
          <path className="steam late" d="M11-70c-8-12 8-18 0-34" />
        </g>
      )}
    </g>
  );
}

// A cup to take away; x and y are the middle of its foot. band: the light stripe under its rim
export const PaperCup = ({ x, y, size = 1, color = "copper", shade = "brand-light", band }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-17-25H17L12-3a4 4 0 0 1-4 3H-8a4 4 0 0 1-4-3z" fill={`var(--${color})`} />
    <path d="M5-25H17L12-3a4 4 0 0 1-4 3H1C4-6 5-14 5-25z" fill={`var(--${shade})`} />
    {band && <path d="M-16.5-22H16.5L15.7-18H-15.7z" fill="var(--gold-tint)" opacity=".85" />}
  </g>
);

// A hanging lamp; x and y are the middle of its rim, and its cord starts at `from`. Its light: a circle with paint-glow
export const Lamp = ({ x, y, size = 1, from = 0 }) => (
  <>
    <path d={`M${x} ${from}V${y - 14 * size}`} stroke="var(--wood-2)" strokeWidth="2.2" />
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <rect x="-4" y="-26" width="8" height="8" rx="2" fill="var(--wood-1)" />
      <path d="M-21 0a21 21 0 0 1 42 0z" fill="var(--brand)" />
      <path d="M-21 0a21 21 0 0 1 14-19.5C-13-12-14-6-14 0z" fill="var(--copper)" />
      <rect x="-21" y="-1" width="42" height="3" rx="1.5" fill="var(--wood-2)" />
      <circle cy="4" r="5" fill="var(--gold-tint)" />
    </g>
  </>
);

// its leaves: [x, y, how far it leans, how big]
const LEAVES = [
  [-34, -126, -30, 8],
  [-4, -150, 0, 9],
  [34, -118, 30, 8],
  [-44, -92, -55, 7],
  [42, -86, 60, 7],
];

export function Plant({ x, y, size = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <Shade x={0} y={2} rx={40} ry={7} />
      <path
        d="M0-58C-8-90-18-110-34-126M0-58C2-96 2-120-4-150M0-58C10-88 22-104 34-118M0-58C-12-80-26-88-44-92M0-58C14-78 28-84 42-86"
        fill="none"
        stroke="var(--wood-6)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {LEAVES.map(([left, top, lean, size]) => (
        <ellipse
          key={left}
          transform={`translate(${left} ${top}) rotate(${lean})`}
          rx={size * 0.7}
          ry={size * 1.7}
          fill="var(--wood-8)"
        />
      ))}
      <path d="M-24-60H24L18 0H-18z" fill="url(#paint-copper)" />
      <rect x="-28" y="-66" width="56" height="11" rx="3" fill="var(--brand-light)" />
    </g>
  );
}
