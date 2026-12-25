// CUSTOMERS AND LOYALTY: the regulars' own mugs in the cupboard. Tapping a mug shows its guest on the card.
import { useState } from "react";
import { Drawing, Paint, Rating, Shade, STEAM } from "./parts.jsx";
import "./Customers.css";
import Stars from "../../../ui/Stars.jsx";

// left, top: where the mug stands. color, letters: the mug and the name on it. A red dot means away for weeks.
const GUESTS = [
  { name: "Rana Haddad", seen: "Friday", visits: 6, average: "4.4", order: "Latte", stars: 4, branch: "Hamra", left: 71, top: 68, color: "brand", letters: "ground" },
  { name: "Karim Nassar", seen: "Monday", visits: 9, average: "4.6", order: "Espresso", stars: 5, branch: "Verdun", left: 161, top: 68, color: "wood-1", letters: "gold-tint" },
  { name: "Lina Saab", seen: "Sunday", visits: 7, average: "4.9", order: "Flat white", stars: 5, branch: "Hamra", left: 251, top: 68, color: "wood-7", letters: "wood-1" },
  { name: "Nour Khalil", seen: "7 weeks ago", isAway: true, visits: 4, average: "4.1", order: "Latte", stars: 3, branch: "Jounieh", left: 341, top: 68, color: "white", letters: "brand" },
  { name: "Maya Khoury", seen: "yesterday", visits: 12, average: "4.8", order: "Iced latte", stars: 5, branch: "Hamra", left: 71, top: 170, color: "white", letters: "brand" },
  { name: "Jad Fares", seen: "6 weeks ago", isAway: true, visits: 5, average: "3.9", order: "Mocha", stars: 3, branch: "Verdun", left: 161, top: 170, color: "brand-soft", letters: "ink" },
  { name: "Tarek Aoun", seen: "5 weeks ago", isAway: true, visits: 8, average: "4.2", order: "Cappuccino", stars: 2, branch: "Jounieh", left: 71, top: 252, color: "wood-1", letters: "gold-tint" },
  { name: "Sami Daher", seen: "9 weeks ago", isAway: true, visits: 3, average: "3.4", order: "Espresso", stars: 2, branch: "Jounieh", left: 161, top: 252, color: "brand", letters: "ground" },
];

function Cupboard() {
  return (
    <Drawing width={620}>
      <Paint id="paint-cupboard" stops={[[0, "lamp-pale"], [1, "wood-8"]]} />
      <Shade x={240} y={377} rx={230} ry={13} />
      <path d="M24 370V96C24 30 120-24 240-24S456 30 456 96V370" fill="var(--wood-5)" stroke="var(--wood-6)" strokeWidth="3" />
      <path d="M44 330V102C44 48 130-2 240-2S436 48 436 102V330z" fill="var(--wood-3)" />
      <path d="M52 322V104C52 54 134 8 240 8S428 54 428 104V322z" fill="url(#paint-cupboard)" />
      <ellipse cx="240" cy="60" rx="170" ry="80" fill="url(#paint-glow)" opacity=".7" />
      {[124, 226].map((y) => (
        <g key={y}>
          <rect x="52" y={y} width="376" height="11" fill="var(--wood-6)" />
          <rect x="52" y={y} width="376" height="3" fill="var(--wood-7)" />
          <rect x="52" y={y + 11} width="376" height="7" fill="var(--wood-4)" opacity=".28" />
        </g>
      ))}
      <rect x="24" y="316" width="432" height="54" fill="var(--wood-4)" />
      <rect x="14" y="308" width="452" height="13" rx="3" fill="var(--wood-6)" />
      <rect x="14" y="308" width="452" height="4" rx="2" fill="var(--wood-7)" />
      {[40, 246].map((x) => (
        <g key={x}>
          <rect x={x} y="330" width="192" height="30" rx="2" fill="var(--wood-3)" />
          <circle cx={x + 96} cy="345" r="4" fill="var(--brass-light)" />
        </g>
      ))}
      <path d="M222-30H258L252-8H228z" fill="var(--wood-6)" />
      <path
        d="M240-12.2c-1.3-1.3-7.2-4.9-7.2-9.2 0-2.3 1.8-3.8 3.6-3.8s3 .9 3.6 2.2c.6-1.3 1.8-2.2 3.6-2.2s3.6 1.5 3.6 3.8c0 4.3-5.9 7.9-7.2 9.2z"
        fill="var(--ground)"
      />
    </Drawing>
  );
}

function Mug({ guest: { name, left, top, color, letters }, isPicked, onPick }) {
  return (
    <button
      type="button"
      className="mug"
      aria-label={name}
      aria-pressed={isPicked}
      onClick={onPick}
      style={{ "--left": `${left}px`, "--top": `${top}px`, "--mug": `var(--${color})`, "--letters": `var(--${letters})` }}
    >
      <svg width="82" height="60" viewBox="-5 -6 82 60" aria-hidden="true">
        <Shade x={33} y={50} rx={40} ry={6} />
        <path d="M56 11h7a12 12 0 0 1 0 25h-9" fill="none" stroke="var(--mug)" strokeWidth="7" strokeLinecap="round" />
        <path d="M0 0H58V34A16 16 0 0 1 42 50H16A16 16 0 0 1 0 34z" fill="var(--mug)" />
        <path d="M44 0H58V34A16 16 0 0 1 42 50H34C41 46 44 40 44 32z" fill="var(--wood-4)" opacity=".2" />
        <rect width="58" height="5" fill="var(--wood-4)" opacity=".26" />
        <rect x="5" y="8" width="5" height="28" rx="2.5" fill="var(--white)" opacity=".35" />
        <text x="30" y="30" textAnchor="middle" fill="var(--letters)">
          {name.split(" ")[0]}
        </text>
        <g className="mug-steam" transform="translate(29 -6)">
          <path className="steam" d={STEAM} fill="none" stroke="var(--wood-6)" strokeWidth="4" strokeLinecap="round" />
        </g>
      </svg>
    </button>
  );
}

export default function Customers() {
  const [picked, setPicked] = useState(4);
  const guest = GUESTS[picked];
  return (
    <div className="scene scene-customers">
      <div className="scene-art">
        <Cupboard />
        <div role="group" aria-label="Your regulars">
          {GUESTS.map((one, i) => (
            <Mug key={one.name} guest={one} isPicked={i === picked} onPick={() => setPicked(i)} />
          ))}
        </div>
      </div>
      <div className="screen guest" aria-live="polite">
        <div className="guest-head">
          <span className="initials">{guest.name.replace(/[^A-Z]/g, "")}</span>
          <span>
            <b>{guest.name}</b>
            <small className={guest.isAway ? "away" : ""}>Last seen {guest.seen}</small>
          </span>
        </div>
        <p className="guest-order">
          {guest.order}
          <Rating count={guest.stars} size={25} />
        </p>
        <div className="guest-numbers">
          <span>
            <b>{guest.visits}</b>
            <small>visits</small>
          </span>
          <span>
            <b>
              {guest.average}
              <Stars count={1} size={17} />
            </b>
            <small>average</small>
          </span>
          <span>
            <b className="is-word">{guest.branch}</b>
            <small>branch</small>
          </span>
        </div>
      </div>
    </div>
  );
}
