// The fine-line pictures of "What guests love" on the reviews page (LOVE_ICONS in src/core/pages.js), drawn in
// the current text colour. size: pixels.
const FINE = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" };
const HATCH = { strokeWidth: 0.9, opacity: 0.7 };

const DRAWINGS = {
  // a takeaway cup leaning forward, with speed lines
  fast: (
    <>
      <path d="M3 22h7M1 28h10M5 34h6" opacity=".7" />
      <g transform="rotate(-10 28 26)">
        <path d="M18 16h21l-2.5 24.5a3 3 0 0 1-3 2.7h-10a3 3 0 0 1-3-2.7Z" />
        <path d="M16.5 11.5h24v4.5h-24z" />
        <path d="M23.5 8h10v3.5h-10z" />
        <path d="M19.2 25h18.6M19.9 33h17.2" />
        <path d="M30.5 27l-2 4.5M33 27l-2 4.5M35.5 27l-2 4.5" {...HATCH} />
      </g>
    </>
  ),
  // two cups clinking
  staff: (
    <>
      <g transform="rotate(-14 16 28)">
        <path d="M7 16h17l-2 22a2.5 2.5 0 0 1-2.5 2.3h-8A2.5 2.5 0 0 1 9 38Z" />
        <path d="M6 12.5h19v4H6z" />
        <path d="M12 22l-1.5 9M15 22l-1.5 9M18 22l-1.5 9" {...HATCH} />
      </g>
      <g transform="rotate(14 32 28)">
        <path d="M24 16h17l-2 22a2.5 2.5 0 0 1-2.5 2.3h-8A2.5 2.5 0 0 1 26 38Z" />
        <path d="M23 12.5h19v4H23z" />
        <path d="M30 22l-1.5 9M33 22l-1.5 9M36 22l-1.5 9" {...HATCH} />
      </g>
      <path d="M24 2.5v4M19 4l2 3M29 4l-2 3" />
    </>
  ),
  // a frappe: dome lid, whipped cream, straw, drizzle
  frappe: (
    <>
      <path d="M30.5 2.5 26 15" />
      <path d="M13 19c0-4.6 3.6-6.6 6.2-6.6.9-3 8.7-3 9.6 0 2.6 0 6.2 2 6.2 6.6Z" />
      <path d="M18 16.5c2-2 4-1 6-2.5M22 17c2-1 4 0 6-1.5" strokeWidth=".9" />
      <path d="M11.5 19h25v4h-25z" />
      <path d="M13.5 23h21l-2.2 19.5a2.5 2.5 0 0 1-2.5 2.2H18.2a2.5 2.5 0 0 1-2.5-2.2Z" />
      <path d="M14.6 31c3-1.4 5.6 1.4 9.4 0s6.4 1.4 9.4 0" />
      <path d="M18 35l-1 5M21 35l-1 5M24 35l-1 5M27 35l-1 5M30 35l-1 5" {...HATCH} />
    </>
  ),
  // an iced glass with cubes and drops
  iced: (
    <>
      <path d="M30 2l-2.6 16" />
      <path d="M12.5 9h23l-2.8 33a3 3 0 0 1-3 2.7H18.3a3 3 0 0 1-3-2.7Z" />
      <path d="M14.6 19h18.8" />
      <rect x="17.5" y="13" width="7.5" height="7.5" rx="1.4" transform="rotate(-12 21 17)" />
      <rect x="24.5" y="21" width="6.5" height="6.5" rx="1.3" transform="rotate(10 28 24)" />
      <path d="M18 30l-1 9M21 30l-1 9M24 30l-1 9M27 30l-1 9M30 30l-1 9" {...HATCH} />
      <path d="M38.5 22v2M39.5 28v1.5" strokeWidth="2" />
    </>
  ),
};

export default function LoveIcon({ name, size = 40, className }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <g {...FINE}>{DRAWINGS[name] || DRAWINGS.fast}</g>
    </svg>
  );
}
