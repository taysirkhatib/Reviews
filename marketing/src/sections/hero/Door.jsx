// THE CAFÉ DOOR: a stone arch with the warm room behind it, and a fine-line arch around the whole picture
import { archPath, Lamp, Paint, Plant, QrCode, Shade, Star, Steam } from "../../ui/drawing.jsx";

const FLOOR = 560;
const door = (half) => archPath(190, half, 312, FLOOR);
const bigArch = (radius) => archPath(440, radius, 474, FLOOR);

// Round the big arch: the stone joints between its two outer lines, and a row of beads
const ANGLES = Array.from({ length: 41 }, (_, i) => Math.PI + (i * Math.PI) / 40);
const point = (radius, angle) => `${(440 + radius * Math.cos(angle)).toFixed(1)} ${(474 + radius * Math.sin(angle)).toFixed(1)}`;

// on the shelf: [left, width, height, colour]
const JARS = [
  [84, 24, 30, "brand-soft"],
  [112, 20, 38, "wood-8"],
  [214, 22, 26, "copper"],
  [240, 26, 36, "wood-5"],
  [270, 22, 30, "wood-8"],
];

export default function Door() {
  return (
    <>
      <Paint id="paint-room" stops={[[0, "gold-tint"], [0.4, "lamp"], [1, "peach"]]} />
      <linearGradient id="paint-doorstep" x2=".55" y2="1">
        <stop offset="0" stopColor="var(--lamp-deep)" stopOpacity=".85" />
        <stop offset="1" stopColor="var(--lamp-deep)" stopOpacity="0" />
      </linearGradient>
      <clipPath id="cafe-room">
        <path d={`${door(128)}z`} />
      </clipPath>
      <g className="evening-arch" fill="none" stroke="var(--brand-soft)" strokeWidth="1.3">
        <path d={`${bigArch(432)}z`} fill="var(--ground)" fillOpacity=".62" stroke="none" />
        <path d={bigArch(432) + bigArch(441) + bigArch(459)} />
        <path d={ANGLES.map((angle) => `M${point(441, angle)}L${point(459, angle)}`).join("")} strokeWidth=".9" />
        <path d={ANGLES.map((angle) => `M${point(469, angle)}h.1`).join("")} strokeWidth="3" strokeLinecap="round" />
      </g>
      <Shade x={230} y={565} rx={250} ry={12} />
      <path d="M62 560H318L508 604H32z" fill="url(#paint-doorstep)" />
      <path d={`${door(150)}z`} fill="url(#paint-stone)" />
      <path d={door(150)} fill="none" stroke="var(--stone-line)" strokeWidth="1.5" />
      <path d={door(141)} fill="none" stroke="var(--white)" strokeWidth="2" />
      <path d={`${door(128)}z`} fill="url(#paint-room)" />
      <g clipPath="url(#cafe-room)">
        <rect x="60" y="346" width="260" height="8" fill="var(--wood-6)" />
        <rect x="60" y="354" width="260" height="5" fill="var(--wood-4)" opacity=".25" />
        {JARS.map(([x, width, height, color]) => (
          <g key={x}>
            <rect x={x} y={346 - height} width={width} height={height} rx="3" fill={`var(--${color})`} />
            <rect x={x + 2} y={341 - height} width={width - 4} height="6" rx="2" fill="var(--wood-3)" />
            <rect x={x + 3} y={351 - height} width="3" height={height - 12} rx="1.5" fill="var(--white)" opacity=".35" />
          </g>
        ))}
        <circle cx="132" cy="280" r="62" fill="url(#paint-glow)" />
        <Lamp x={132} y={262} from={170} />
        <circle cx="248" cy="254" r="62" fill="url(#paint-glow)" />
        <Lamp x={248} y={236} from={170} />
        <g transform="translate(162 440)">
          <path d="M-34 0C-35-34-30-52-12-57H12C30-52 35-34 34 0z" fill="var(--white)" />
          <path d="M14-56C30-51 35-34 34 0H20C22-22 21-44 14-56z" fill="var(--line-strong)" />
          <path d="M-19 0V-34C-19-40-15-42-12-42L-9-57H-5C-4-46 4-46 5-57H9L12-42C15-42 19-40 19-34V0z" fill="var(--brand)" />
          <rect x="-8" y="-72" width="16" height="20" rx="7" fill="var(--skin-light)" />
          <path d="M-15-88C-15-105 15-105 15-88 15-74 9-65 0-65S-15-74-15-88z" fill="var(--skin-light)" />
          <path d="M-17-86C-20-108-6-113 2-112 16-111 20-101 17-86 15-91 13-96 9-98 0-94-9-95-13-97-15-94-16-91-17-86z" fill="var(--wood-1)" />
        </g>
        <g className="evening-code">
          <path d="M79 440L82 392a4 4 0 0 1 4-4h26a4 4 0 0 1 4 4L119 440z" fill="var(--white)" stroke="var(--stone-line)" strokeWidth="1" />
          <QrCode x={87.5} y={394} size={23.1} />
          <Star x={86.5} y={421.5} size={5.04} />
          <Star x={91.5} y={421.5} size={5.04} />
          <Star x={96.5} y={421.5} size={5.04} />
          <Star x={101.5} y={421.5} size={5.04} />
          <Star x={106.5} y={421.5} size={5.04} />
          <rect x="75" y="436" width="48" height="5" rx="2" fill="var(--wood-2)" />
        </g>
        <g transform="translate(246 440) scale(0.94)">
          <rect x="-40" y="-58" width="78" height="50" rx="5" fill="var(--brand)" />
          <rect x="-40" y="-58" width="78" height="12" rx="5" fill="var(--brand-light)" />
          <rect x="-40" y="-58" width="14" height="50" rx="5" fill="var(--wood-6)" opacity=".7" />
          <rect x="-34" y="-40" width="66" height="5" rx="2" fill="var(--wood-2)" />
          <rect x="-23" y="-36" width="14" height="7" rx="2" fill="var(--wood-1)" />
          <path d="M-22-16h12v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4z" fill="var(--white)" />
          <rect x="7" y="-36" width="14" height="7" rx="2" fill="var(--wood-1)" />
          <path d="M8-16h12v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4z" fill="var(--white)" />
          <circle cx="-1" cy="-52" r="3" fill="var(--brass-light)" />
          <rect x="-44" y="-8" width="86" height="8" rx="2" fill="var(--wood-1)" />
          <path d="M-28-70h16v6a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z" fill="var(--white)" />
          <path d="M-8-70h16v6a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z" fill="var(--white)" />
          <path d="M12-70h16v6a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z" fill="var(--white)" />
          <Steam x={-1} y={-82} size={0.55} />
        </g>
        <rect x="60" y="440" width="262" height="13" fill="var(--brand-soft)" />
        <rect x="60" y="440" width="262" height="4" fill="var(--peach-light)" />
        <rect x="60" y="453" width="262" height="107" fill="var(--wood-5)" />
        {[70, 154, 238].map((x) => (
          <g key={x}>
            <rect x={x} y="465" width="72" height="78" rx="2" fill="var(--wood-4)" />
            <path d={`M${x} 543V465h72`} fill="none" stroke="var(--white)" strokeWidth="1.4" opacity=".22" />
          </g>
        ))}
        <rect x="60" y="551" width="262" height="9" fill="var(--wood-3)" />
        <path d="M60 310H76V560H60z" fill="var(--wood-2)" opacity=".16" />
      </g>
      <path d={door(128)} fill="none" stroke="var(--wood-5)" strokeWidth="5" />
      <path d="M172 144H208L201 185H179z" fill="url(#paint-stone)" stroke="var(--stone-line)" strokeWidth="1.2" />
      <g className="evening-plant">
        <Plant x={20} y={564} size={0.92} />
      </g>
    </>
  );
}
