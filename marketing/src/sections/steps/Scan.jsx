// STEP 1: the code on a café table, beside a cup of coffee
import { Cup, QrCode, Shade } from "../../ui/drawing.jsx";

export default function Scan() {
  return (
    <svg className="step-picture" viewBox="0 0 260 226" aria-hidden="true">
      <Shade x={130} y={217} rx={96} ry={8} />
      <rect x="122" y="146" width="16" height="60" fill="var(--wood-4)" />
      <rect x="122" y="146" width="6" height="60" fill="var(--wood-6)" />
      <path d="M84 214C90 202 112 201 130 201S170 202 176 214z" fill="var(--wood-2)" />
      <rect x="26" y="134" width="208" height="13" rx="6" fill="var(--wood-6)" />
      <rect x="26" y="134" width="208" height="4" rx="2" fill="var(--peach)" />
      <path d="M52 134L58 26a7 7 0 0 1 7-6H137a7 7 0 0 1 7 6L150 134z" fill="var(--white)" stroke="var(--line-strong)" strokeWidth="1.4" />
      <text x="101" y="42" textAnchor="middle" fontSize="10.8" fontWeight="800" letterSpacing="-.2" fill="var(--ink)">
        Rate your visit
      </text>
      <QrCode x={69} y={51} size={64} />
      <rect x="46" y="128" width="110" height="6" fill="var(--wood-4)" />
      <Cup x={187.4} y={127.5} size={0.565} steam="brand-soft" />
    </svg>
  );
}
