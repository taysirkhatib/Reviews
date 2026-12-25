// TELEGRAM BOT: a bell rings by the night window, and the owner's phone shows the low rating
import { arch, Drawing, Houses, Paint, Rating, Shade, StoneArch } from "./parts.jsx";
import "./TelegramBot.css";
import Icon from "../../../ui/Icon.jsx";

// [x, y, size]
const STARS = [
  [232, 150, 1.8],
  [262, 96, 1.5],
  [300, 62, 1.4],
  [334, 44, 2],
  [404, 34, 1.5],
  [452, 62, 1.8],
  [476, 168, 1.6],
  [488, 44, 1.3],
  [548, 176, 1.6],
];
const FAR_HOUSES = [
  [196, 46, 236, "gable"],
  [452, 52, 232, "gable"],
  [506, 58, 214, "dome"],
];
const NEAR_HOUSES = [
  [466, 46, 284, "flat"],
  [516, 56, 262, "steps"],
];

function Bell() {
  return (
    <>
      <g fill="none" stroke="var(--wood-2)" strokeLinecap="round">
        <path d="M176 86H100" strokeWidth="5" />
        <path d="M172 116C150 114 134 104 128 88" strokeWidth="3.5" />
      </g>
      <rect x="172" y="76" width="8" height="50" rx="3" fill="var(--wood-2)" />
      <path
        className="bell-sound"
        d="M54 122a40 40 0 0 0 0 30M42 114a60 60 0 0 0 0 46M146 122a40 40 0 0 1 0 30M158 114a60 60 0 0 1 0 46"
        fill="none"
        stroke="var(--copper)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <g transform="translate(100 88) scale(.96)">
        <g className="bell">
          <path d="M0-2V8" fill="none" stroke="var(--wood-4)" strokeWidth="4" strokeLinecap="round" />
          <path d="M0 4C-19 6-22 24-23.5 42-24.5 51-31 55-33 60H33C31 55 24.5 51 23.5 42 22 24 19 6 0 4z" fill="url(#paint-brass)" />
          <rect x="-35" y="58" width="70" height="8" rx="4" fill="var(--brand-light)" />
          <rect x="-35" y="58" width="70" height="3" rx="1.5" fill="var(--brass-light)" />
          <circle cy="71" r="7" fill="var(--wood-4)" />
          <path d="M-14 16c-4 8-5 18-6 30 4 1 7 0 8-1 1-12 2-20 5-28 1-4-5-5-7-1z" fill="var(--gold-tint)" opacity=".6" />
        </g>
      </g>
    </>
  );
}

export default function TelegramBot() {
  return (
    <div className="scene scene-telegram">
      <div className="scene-art">
        <Drawing width={640}>
          <Paint id="paint-night" stops={[[0, "night-deep"], [0.5, "night-light"], [1, "wood-6"]]} />
          <Paint id="paint-brass" across stops={[[0, "brand"], [0.22, "brass-light"], [0.5, "brass"], [0.8, "brand-light"], [1, "wood-4"]]} />
          <clipPath id="night-window">
            <path d="M210 360V196a178 178 0 0 1 356 0V360z" />
          </clipPath>
          <Shade x={384} rx={250} ry={14} />
          <StoneArch x={384} half={208} spring={196} keystone={[-26, 20]}>
            <path d={arch(384, 184, 196)} fill="var(--ink)" />
            <g clipPath="url(#night-window)">
              <rect x="200" width="370" height="370" fill="url(#paint-night)" />
              <g fill="var(--lamp-pale)">
                {STARS.map(([x, y, size]) => (
                  <circle key={x} cx={x} cy={y} r={size} />
                ))}
                <circle cx="516" cy="116" r="40" opacity=".12" />
                <path d="M516 88a28 28 0 1 0 25 40 23 23 0 0 1-25-40z" />
              </g>
              <g opacity=".72">
                <Houses list={FAR_HOUSES} wall="var(--wood-3)" light="var(--gold)" lit={3} />
              </g>
              <Houses list={NEAR_HOUSES} wall="var(--ink)" light="var(--gold)" lit={6} />
            </g>
          </StoneArch>
          <Bell />
        </Drawing>
      </div>
      <div className="scene-floor">
        <div className="phone">
          <div className="phone-screen">
            <p className="lock-screen">
              <b>20:41</b>
              Friday
            </p>
          </div>
        </div>
        <div className="screen alert">
          <span className="initials">
            <Icon name="bell" size={21} stroke={1.9} />
          </span>
          <div>
            <p>
              <b>Rately alerts</b>
              <small>Telegram</small>
            </p>
            <p className="alert-title">Low rating, Hamra</p>
            <p className="alert-rating">
              Coffee
              <Rating count={2} size={18} />
            </p>
            <p className="alert-why">Not hot enough</p>
          </div>
        </div>
      </div>
    </div>
  );
}
