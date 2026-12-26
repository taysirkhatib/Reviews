// STEPS 3 AND 4, THE DRINK: a coffee and its thermometer. First it is grey, lukewarm and spilled; then it is hot, and the
// barista pours the milk.
import UnderArch from "./UnderArch.jsx";
import { Cup, PaperCup, Steam } from "../../ui/drawing.jsx";

// the colours of the place, before and after
const COLD = { wall: "url(#paint-wall-dim)", tiles: "var(--steel)", jar: "var(--night-edge)", lid: "var(--night-light)", top: "var(--steel)", edge: "var(--steel-light)", front: "var(--steel-dark)" };
const WARM = { wall: "url(#paint-wall)", tiles: "var(--brass)", jar: "var(--wood-4)", lid: "var(--wood-2)", top: "var(--wood-7)", edge: "var(--tint-strong)", front: "url(#paint-wood)" };

const TILES = Array.from({ length: 11 }, (_, row) => {
  const y = 24 + row * 17;
  return `M20 ${y}H270${Array.from({ length: 8 }, (_, i) => `M${20 + i * 36 + (row % 2) * 18} ${y}v17`).join("")}`;
}).join("");

// two used paper cups, one in the other: [y, its colour, its dark side]
const OLD_CUPS = [
  [211, "steel", "steel-dark"],
  [189, "steel-dark", "night-edge"],
];

const Spilled = () => (
  <g transform="translate(140 198) scale(1.15)" fill="var(--night-edge)">
    <path d="M-40-5c8-4 18-1 26 0 9 1 10 5 1 6-10 1-32 0-27-6z" opacity=".75" />
    <path d="M-31-45c1 8 0 15 2 23 1 6 6 6 6 0 0-7-2-14-1-21z" />
    <ellipse cy="-51" rx="37" ry="7.5" />
    <ellipse cx="-6" cy="-50.5" rx="21" ry="3.4" fill="var(--steel)" opacity=".8" />
  </g>
);

// A hand with the steel jug
const Milk = () => (
  <>
    <path d="M176 104C171 112 168 124 167 137" fill="none" stroke="var(--line-strong)" strokeWidth="6.4" strokeLinecap="round" />
    <path d="M175.5 104C170.5 112 167.5 124 166.5 137" fill="none" stroke="var(--white)" strokeWidth="4.2" strokeLinecap="round" />
    <g transform="translate(220 98) rotate(-48)">
      <path
        d="M20-15H29a8 8 0 0 1 8 8V8a8 8 0 0 1-8 8H25"
        fill="none"
        stroke="var(--steel-dark)"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M-20-27C-21-14-28-4-28 10V21A6 6 0 0 0-22 27H22A6 6 0 0 0 28 21V10C28-4 21-14 20-27z" fill="url(#paint-steel)" />
      <path d="M-20-27L-34-32C-31-20-26-12-23-7z" fill="var(--sand)" />
      <path d="M-24 4C-24-6-18-14-16-24L-10-24C-12-12-17-4-17 6V20H-24z" fill="var(--white)" opacity=".7" />
      <rect x="-28" y="17" width="56" height="3" fill="var(--steel-dark)" opacity=".35" />
      <ellipse cx="-2" cy="-27" rx="22" ry="4.6" fill="var(--white)" />
      <ellipse cx="-2" cy="-27" rx="22" ry="4.6" fill="none" stroke="var(--steel)" strokeWidth="1.4" />
    </g>
    <path d="M300 66L262 56C254 62 252 76 256 86L300 118z" fill="var(--copper)" />
    <path d="M300 100L259 82C257 84 256 85 256 86L300 118z" fill="var(--brand)" opacity=".55" />
    <path d="M263 54L252 82 246 79 256 51z" fill="var(--peach-light)" />
    <path d="M254 53C246 50 238 54 235 60 232 67 236 72 235 77 236 83 244 84 249 80L257 60z" fill="var(--skin-light)" />
    <path
      d="M236 62C240 60 245 61 248 64M234.5 69C239 66 244 67 247 70M236 76C239 73 243 73 246 75"
      fill="none"
      stroke="var(--skin-tan)"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </>
);

export default function Drink({ isFixed }) {
  const { wall, tiles, jar, lid, top, edge, front } = isFixed ? WARM : COLD;
  const needle = isFixed ? "var(--ink)" : "var(--red)";
  return (
    <UnderArch id={isFixed ? "drink-after" : "drink-before"}>
      <rect x="20" y="8" width="250" height="206" fill={wall} />
      <path d={TILES} fill="none" stroke={tiles} opacity=".3" />
      {isFixed && <circle className="step-light" cx="150" cy="96" r="112" fill="url(#paint-glow)" />}
      <rect x="34" y="172" width="25" height="40" rx="4" fill={jar} />
      <rect x="37" y="178" width="4" height="28" rx="2" fill="var(--white)" opacity=".3" />
      <rect x="32" y="166" width="29" height="8" rx="3" fill={lid} />
      {!isFixed &&
        OLD_CUPS.map(([y, color, shade]) => <PaperCup x={243} y={y} size={0.86} color={color} shade={shade} key={y} />)}
      <rect x="20" y="210" width="250" height="8" fill={top} />
      <rect x="20" y="210" width="250" height="2.6" fill={edge} />
      <rect x="20" y="218" width="250" height="22" fill={front} />
      <Cup x={140} y={198} size={1.15} steam={false} />
      {!isFixed && <Spilled />}
      <path d="M100 96L127 141" fill="none" stroke="var(--steel-dark)" strokeWidth="5.4" strokeLinecap="round" />
      <path d="M99 96L126 141" fill="none" stroke="var(--white)" strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
      <circle cx="94" cy="88" r="23" fill="var(--wood-2)" />
      <circle cx="93" cy="87" r="23" fill="none" stroke="var(--brand-soft)" strokeWidth="1.2" />
      <circle cx="94" cy="88" r="19" fill="var(--ground)" />
      <path d="M82.5 96A14 14 0 0 1 92.1 74.1" fill="none" stroke="var(--steel-light)" strokeWidth="5" />
      <path d="M94.5 74A14 14 0 0 1 107.7 85.1" fill="none" stroke="var(--gold)" strokeWidth="5" />
      <path d="M108 87.5A14 14 0 0 1 105.5 96" fill="none" stroke="var(--red-light)" strokeWidth="5" />
      <path className={isFixed ? "needle" : "needle is-low"} d="M92.3 90L94 72.5 95.7 90z" fill={needle} />
      <circle cx="94" cy="88" r="3.6" fill={needle} />
      {isFixed && (
        <>
          <g className="step-light">
            <Steam x={142} y={126} size={1.15} color="brand-soft" />
          </g>
          <Milk />
        </>
      )}
    </UnderArch>
  );
}
