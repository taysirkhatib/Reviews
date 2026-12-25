// WHATSAPP FOLLOW-UP: the open café door in the evening, and the message that brings a guest back through it
import { arch, Drawing, Paint, Shade, STEAM, StoneArch } from "./parts.jsx";
import "./FollowUp.css";
import Icon from "../../../ui/Icon.jsx";

function Inside() {
  return (
    <>
      <path d={arch(246, 130, 146)} fill="var(--wood-2)" />
      <path d={arch(246, 118, 146)} fill="url(#paint-evening)" />
      <circle cx="214" cy="112" r="78" fill="url(#paint-glow)" />
      <path d="M214 36V92" stroke="var(--wood-2)" strokeWidth="2.5" />
      <path d="M190 112a24 24 0 0 1 48 0z" fill="var(--brand)" />
      <rect x="168" y="262" width="92" height="7" rx="2" fill="var(--wood-6)" />
      <path d="M181 269V370M247 269V370" stroke="var(--wood-6)" strokeWidth="6" />
      <g transform="translate(212 226) scale(.7)">
        <path className="steam" d={STEAM} fill="none" stroke="var(--white)" strokeWidth="4" strokeLinecap="round" />
      </g>
      <path d="M194 234H230V250a12 12 0 0 1-12 12H206a12 12 0 0 1-12-12z" fill="var(--brand)" />
      <path d="M230 240h4a6 6 0 0 1 0 12h-6" fill="none" stroke="var(--brand)" strokeWidth="4" />
    </>
  );
}

function OpenDoor() {
  return (
    <>
      <path d="M128 146V370L66 388V62C98 78 128 108 128 146z" fill="var(--wood-3)" />
      <path d="M128 146V370L121 372V142C121 110 96 84 66 70V62C98 78 128 108 128 146z" fill="var(--wood-6)" />
      <path d="M76 98C96 110 111 128 111 152V222L76 228z" fill="var(--lamp)" opacity=".95" />
      <path d="M93 110V225M76 170 111 166" stroke="var(--wood-3)" strokeWidth="4.5" />
      <path d="M76 252 111 246V340L76 350z" fill="var(--wood-2)" />
      <path d="M78 348V254L110 249" fill="none" stroke="var(--wood-6)" strokeWidth="1.5" opacity=".7" />
      <rect x="114" y="232" width="6" height="28" rx="3" fill="var(--brass-light)" />
    </>
  );
}

// [x, y, rx, ry]
const LEAVES = [
  [-34, -126, 5.6, 13.6],
  [-4, -150, 6.3, 15.3],
  [34, -118, 5.6, 13.6],
  [-44, -92, 4.9, 11.9],
];

function Plant() {
  return (
    <g className="wide-only">
      <Shade x={24} y={378} rx={40} ry={7} />
      <g transform="translate(26 378) scale(.94)">
        <path
          d="M0-58C-8-90-18-110-34-126M0-58C2-96 2-120-4-150M0-58C10-88 22-104 34-118M0-58C-12-80-26-88-44-92"
          fill="none"
          stroke="var(--wood-6)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {LEAVES.map(([x, y, rx, ry]) => (
          <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill="var(--wood-8)" />
        ))}
        <path d="M-24-60H24L18 0H-18z" fill="url(#paint-pot)" />
        <rect x="-28" y="-66" width="56" height="11" rx="3" fill="var(--brand-light)" />
      </g>
    </g>
  );
}

export default function FollowUp() {
  return (
    <div className="scene scene-followup">
      <div className="scene-art">
        <Drawing width={640}>
          <Paint id="paint-evening" stops={[[0, "lamp-pale"], [0.7, "lamp-deep"], [1, "lamp-low"]]} />
          <Paint id="paint-pot" stops={[[0, "copper"], [1, "brand"]]} />
          <linearGradient id="paint-doorlight" x2="0" y2="1">
            <stop offset="0" stopColor="var(--lamp-deep)" stopOpacity=".9" />
            <stop offset="1" stopColor="var(--lamp-deep)" stopOpacity="0" />
          </linearGradient>
          <path d="M134 370H358L430 408H92z" fill="url(#paint-doorlight)" />
          <StoneArch x={246} half={152} spring={146} keystone={[-28, 8]}>
            <Inside />
          </StoneArch>
          <OpenDoor />
          <path d="M158 380H330L346 398H140z" fill="var(--brand)" />
          <path d="M164 382.5H324L335 395.5H152z" fill="none" stroke="var(--peach-light)" strokeWidth="1.3" />
          <Plant />
        </Drawing>
      </div>
      <div className="screen chat">
        <div className="chat-head">
          <span className="initials">TA</span>
          <span>
            <b>Tarek Aoun</b>
            <small>WhatsApp</small>
          </span>
        </div>
        <div className="chat-body">
          <p className="chat-shop">
            Hi Tarek, we haven’t seen you in a while. Your cappuccino is waiting for you.
            <small>
              10:24
              <Icon name="check" size={14} stroke={2.6} />
              <Icon name="check" size={14} stroke={2.6} />
            </small>
          </p>
          <p>On my way!</p>
        </div>
      </div>
    </div>
  );
}
