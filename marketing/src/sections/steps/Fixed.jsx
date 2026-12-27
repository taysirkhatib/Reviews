// STEP 4: the shop's list on a tablet. What guests said is put right, one after the other
import { PATHS } from "../../ui/icons.js";

const LIST = [
  ["Cold food", "Table 7"],
  ["Slow service", "Hamra"],
  ["Loud music", "Verdun"],
];

const Check = ({ x, y, size, color, stroke }) => (
  <path
    transform={`translate(${x} ${y}) scale(${size / 24})`}
    d={PATHS.check}
    fill="none"
    stroke={`var(--${color})`}
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

export default function Fixed() {
  return (
    <>
      <ellipse className="step-shade" cy="262" rx="110" ry="8" />
      <path d="M-34 236h68l12 27h-92z" fill="var(--night-edge)" />
      <rect x="-52" y="261" width="104" height="6" rx="3" fill="var(--night-light)" />
      <rect x="-106" y="78" width="212" height="172" rx="17" fill="var(--night-deep)" stroke="var(--night-edge)" strokeWidth="1.5" />
      <rect x="-100" y="84" width="200" height="160" rx="12" fill="var(--paper)" />
      <text className="to-right" x="-88" y="110" fontSize="15.5" fontWeight="800" fill="var(--ink)">
        Fixed this week
      </text>
      <Check x={70} y={96} size={18} color="green" stroke={3} />
      {LIST.map(([problem, where], i) => (
        <g transform={`translate(0 ${125 + i * 38})`} key={problem}>
          <rect x="-90" width="180" height="32" rx="9" fill="var(--sand)" />
          <circle cx="-72" cy="16" r="9.5" fill="none" stroke="var(--brand-soft)" strokeWidth="2" />
          <text className="to-right" x="-54" y="20.5" fontSize="12.5" fill="var(--ink)">
            {problem}
          </text>
          <text className="to-left" x="80" y="20.5" fontSize="10.5" fill="var(--muted)">
            {where}
          </text>
          <g className="step-tick" style={{ "--turn": i }}>
            <circle cx="-72" cy="16" r="10.5" fill="var(--green)" />
            <Check x={-79} y={9} size={14} color="white" stroke={3.4} />
          </g>
        </g>
      ))}
    </>
  );
}
