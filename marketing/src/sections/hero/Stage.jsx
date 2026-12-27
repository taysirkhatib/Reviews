// THE PICTURE: a guest presses Send, the shop fixes what was wrong, and the rating grows out of the owner's screen. It is
// 1440 x 800; the story plays in 9 seconds, again and again (Stage.css: when each thing happens).
import { useRef } from "react";
import "./Stage.css";
import Dashboard, { Roll } from "./Dashboard.jsx";
import { ManTaps, WomanRates } from "./Guests.jsx";
import { RIBBON, SHADE, SPINE } from "./growth.js";
import { Paint, archPath } from "../../ui/drawing.jsx";
import Icon from "../../ui/Icon.jsx";
import { PATHS } from "../../ui/icons.js";
import { useLoop } from "../../ui/motion.js";
import Phone from "../../ui/Phone.jsx";
import Stars, { Rating } from "../../ui/Stars.jsx";

const FLOOR = 706;
const COLUMNS = [36, 62, 94, 130, 172]; // how far each one stands out above the laptop

const Drawing = ({ children }) => (
  <svg width="1440" height="800" viewBox="0 0 1440 800">
    {children}
  </svg>
);

const Glow = ({ id, color, opacity }) => (
  <radialGradient id={id}>
    <stop stopColor={`var(--${color})`} stopOpacity={opacity} />
    <stop offset="1" stopColor={`var(--${color})`} stopOpacity="0" />
  </radialGradient>
);

const Behind = () => (
  <Drawing>
    <Glow id="hero-halo" color="peach" opacity=".5" />
    <Paint id="hero-arch" stops={[[0, "peach-light"], [1, "page", 0.2]]} />
    <Paint id="hero-column" stops={[[0, "brass", 0.8], [1, "accent", 0.15]]} />
    <ellipse cx="980" cy="390" rx="600" ry="430" fill="url(#hero-halo)" />
    <path d={`${archPath(960, 340, 400, FLOOR)}z`} fill="url(#hero-arch)" opacity=".7" />
    <g fill="none" stroke="var(--brass)" strokeWidth="1.3">
      <path d={archPath(960, 357, 400, FLOOR)} opacity=".62" />
      <path d={archPath(960, 374, 400, FLOOR)} opacity=".3" />
    </g>
    {COLUMNS.map((height, i) => (
      <rect
        className="hero-column"
        style={{ "--turn": i, "--height": `${height + 6}px` }}
        x={766 + i * 76}
        y={232 - height}
        width="50"
        height={height + 40}
        rx="9"
        fill="url(#hero-column)"
        key={height}
      />
    ))}
    <ellipse cx="990" cy={FLOOR + 6} rx="480" ry="20" fill="var(--wood-3)" opacity=".3" />
  </Drawing>
);

// The chart's own line, which leaves the screen and gets stronger
const Growth = () => (
  <Drawing>
    <linearGradient id="hero-growth" gradientUnits="userSpaceOnUse" x1="700" y1="560" x2="1340" y2="90">
      <stop stopColor="var(--accent)" />
      <stop offset=".5" stopColor="var(--copper)" />
      <stop offset=".66" stopColor="var(--brass)" />
      <stop offset="1" stopColor="var(--accent-light)" />
    </linearGradient>
    <mask id="hero-drawn" maskUnits="userSpaceOnUse" x="560" y="0" width="880" height="800">
      <path className="growth-line" d={SPINE} pathLength="1" fill="none" stroke="var(--white)" strokeWidth="44" />
    </mask>
    <g className="growth">
      <g mask="url(#hero-drawn)">
        <path d={SHADE} transform="translate(4 10)" fill="var(--night-deep)" opacity=".2" />
        <path d={RIBBON} fill="url(#hero-growth)" />
      </g>
      <g className="growth-tip" style={{ offsetPath: `path("${SPINE}")` }}>
        <path d="M-10-35L46 0-10 35Q2 0-10-35z" fill="var(--accent-light)" stroke="var(--accent-light)" strokeWidth="7" strokeLinejoin="round" />
      </g>
    </g>
  </Drawing>
);

const RatingPage = () => (
  <Phone className="hero-phone">
    <i>
      <Icon name="food" size={22} />
    </i>
    <b>Your Restaurant</b>
    <small>Hamra, table 7</small>
    {[["Speed", 5], ["Food", 4], ["Staff", 5]].map(([question, count]) => (
      <p key={question}>
        {question}
        <Rating count={count} size={17} />
      </p>
    ))}
    <p>Tell us more</p>
    <span>Send</span>
  </Phone>
);

const Guests = () => (
  <Drawing>
    <ellipse cx="612" cy="718" rx="58" ry="8" fill="var(--wood-3)" opacity=".3" />
    <ellipse cx="1376" cy="718" rx="54" ry="8" fill="var(--wood-3)" opacity=".3" />
    <g className="breathes">
      <g transform="translate(608 718) scale(1.16)">
        <WomanRates />
      </g>
    </g>
    <g className="hero-man">
      <g className="breathes">
        <g transform="translate(1378 718) scale(-1.16 1.16)">
          <ManTaps />
        </g>
      </g>
    </g>
    {[[604, 415], [1275, 625]].map(([x, y]) => (
      <g transform={`translate(${x} ${y}) scale(1.25)`} key={x}>
        <path className="hero-flying" d={PATHS.star} fill="var(--gold)" />
      </g>
    ))}
  </Drawing>
);

export default function Stage() {
  const stage = useRef(null);
  const isLooping = useLoop(stage, "hero-clock");
  return (
    <div
      className={isLooping ? "hero-stage is-looping" : "hero-stage"}
      ref={stage}
      role="img"
      aria-label="A guest sends a rating from a phone. The shop hears of a low rating and fixes it, and its average grows from 3.8 to 4.6 stars on the owner’s laptop."
    >
      <div aria-hidden="true">
        <Behind />
        <Dashboard />
        <Growth />
        <RatingPage />
        <Guests />
        <div className="hero-average">
          <Roll values={["3.8", "4.0", "4.2", "4.4", "4.6"]} />
          <Stars count={1} size={35} />
        </div>
        <div className="hero-bubble">
          <Stars size={21} />
        </div>
        <div className="hero-alert">
          <i>
            <Icon name="bell" size={21} />
          </i>
          <b>Low rating</b>
          <small>
            <Rating count={2} size={13} /> Slow
          </small>
        </div>
        <div className="hero-fixed">
          <Icon name="check" size={17} stroke={2.6} />
          Fixed
        </div>
      </div>
    </div>
  );
}
