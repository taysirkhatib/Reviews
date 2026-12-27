// STEP 1: the shop's stand with its code on the table, and a phone that is scanning it
import { QrCode } from "../../ui/drawing.jsx";

// the four corners the phone's camera draws around the code: [x, y, to the right or left, down or up]
const CORNERS = [
  [11, 33, 1, 1],
  [73, 33, -1, 1],
  [11, 107, 1, -1],
  [73, 107, -1, -1],
];

const Stand = () => (
  <>
    <path d="M-104 246H28l8 17H-112z" fill="var(--brand)" />
    <rect x="-112" y="262" width="148" height="6" rx="3" fill="var(--wood-2)" />
    <rect x="-99" y="88" width="122" height="162" rx="13" fill="var(--paper)" />
    <path d="M-99 119V101a13 13 0 0 1 13-13H10a13 13 0 0 1 13 13V119z" fill="var(--accent-light)" />
    <text x="-38" y="109" fontSize="13.5" fill="var(--white)">
      Table 7
    </text>
    <QrCode x={-81} y={128} size={86} />
    <text x="-38" y="235" fontSize="13" fill="var(--ink)">
      Rate your visit
    </text>
  </>
);

const Camera = () => (
  <g transform="translate(28 104) rotate(7 42 82)">
    <rect x="6" y="8" width="84" height="164" rx="16" fill="var(--night-deep)" opacity=".4" />
    <rect width="84" height="164" rx="16" fill="var(--night-deep)" stroke="var(--night-edge)" strokeWidth="1.5" />
    <rect x="4.5" y="4.5" width="75" height="155" rx="12" fill="url(#paint-camera)" />
    <rect x="31" y="9" width="22" height="6" rx="3" fill="var(--night-deep)" />
    <rect x="17" y="40" width="50" height="60" rx="6" fill="var(--paper)" />
    <QrCode x={23} y={46} size={38} />
    <rect x="29" y="90" width="26" height="3.5" rx="2" fill="var(--steel)" />
    <g fill="none" stroke="var(--gold-light)" strokeWidth="3" strokeLinecap="round">
      {CORNERS.map(([x, y, across, down]) => (
        <path d={`M${x} ${y + down * 13}v${-down * 9}q0 ${-down * 4} ${across * 4} ${-down * 4}h${across * 9}`} key={`${x} ${y}`} />
      ))}
    </g>
    <rect className="scan-line" x="14" y="43" width="56" height="2.5" rx="1.2" fill="var(--gold)" />
    <rect x="10" y="122" width="64" height="24" rx="12" fill="url(#paint-button)" />
    <text x="42" y="138" fontSize="10.5" fill="var(--white)">
      Open
    </text>
  </g>
);

export default function Scan() {
  return (
    <g transform="translate(-13 0)">
      <ellipse className="step-shade" cy="262" rx="92" ry="8" />
      <Stand />
      <Camera />
    </g>
  );
}
