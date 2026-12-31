// THE LAPTOP: its screen is a window onto the street with the three branches, or onto the one that is picked
import { BRANCHES, isLow } from "./numbers.js";
import { FRONTS, WindowLight } from "./ShopFronts.jsx";
import { Paint, Shade } from "../../ui/drawing.jsx";
import Stars, { Rating } from "../../ui/Stars.jsx";
import { ManTaps, WomanRates } from "../hero/Guests.jsx";

// the picture is 820 x 400
const GROUND = 322;
const MIDDLES = [148, 410, 672]; // of the three shops
const SHOP = 1.62; // how much larger than in ShopFronts.jsx
const CLOSER = 1.42;

const Average = ({ value, size }) => (
  <b className={isLow(value) ? "is-low" : undefined}>
    {value}
    <Stars count={1} size={size} />
  </b>
);

const Tree = ({ x }) => (
  <g transform={`translate(${x} ${GROUND + 2})`}>
    <rect x="-3" y="-60" width="6" height="60" fill="var(--wood-4)" />
    <circle cy="-82" r="27" fill="var(--brand-soft)" />
    <circle cx="-14" cy="-70" r="18" fill="var(--brand-soft)" />
    <circle cx="12" cy="-94" r="17" fill="var(--peach)" />
  </g>
);

const Guest = ({ x, toLeft, children }) => (
  <g transform={`translate(${x} ${GROUND + 8}) scale(${toLeft ? -0.38 : 0.38} .38)`}>
    <Shade x={0} y={0} rx={50} ry={9} />
    {children}
  </g>
);

function Street({ picked }) {
  const move = picked ? `translate(${410 - CLOSER * MIDDLES[picked - 1]}px, ${334 - CLOSER * GROUND}px) scale(${CLOSER})` : "none";
  return (
    <svg className="street-view" viewBox="0 0 820 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <WindowLight />
      <Paint id="paint-evening" stops={[[0, "lamp-deep"], [0.55, "lamp-pale"], [1, "gold-tint"]]} />
      <Paint id="paint-road" stops={[[0, "stone-line"], [1, "brand-soft"]]} />
      <rect width="820" height="400" fill="url(#paint-evening)" />
      <circle cx="410" cy="150" r="190" fill="var(--white)" opacity=".28" />
      <circle cx="410" cy="150" r="120" fill="var(--white)" opacity=".3" />
      <g className="street-camera" style={{ transform: move }}>
        <path
          d={`M-300 ${GROUND}V214h70v-36h84v30h76v-52h64v64h80v-40h72v28h86v-58h66v44h92v-30h70v52h80v-34h76v30h66v-48h84v58h90V${GROUND}z`}
          fill="var(--peach)"
          opacity=".42"
        />
        <rect x="-400" y={GROUND} width="1700" height="200" fill="url(#paint-road)" />
        <rect x="-400" y={GROUND} width="1700" height="9" fill="var(--page)" />
        {[8, 279, 541, 812].map((x) => (
          <Tree x={x} key={x} />
        ))}
        {FRONTS.map((Front, i) => (
          <g className={picked && picked !== i + 1 ? "is-far" : undefined} key={i}>
            <g transform={`translate(${MIDDLES[i] - 74 * SHOP} ${GROUND - 100 * SHOP}) scale(${SHOP})`}>
              <Front />
            </g>
          </g>
        ))}
        <Guest x={262}>
          <WomanRates />
        </Guest>
        <Guest x={556} toLeft>
          <ManTaps />
        </Guest>
      </g>
    </svg>
  );
}

export default function Laptop({ picked, onPick }) {
  const { average, says, guests } = BRANCHES[picked];
  return (
    <div className="laptop">
      <div className="laptop-lid">
        <div className="laptop-screen">
          <Street picked={picked} />
          {!picked &&
            MIDDLES.map((middle, i) => (
              <button type="button" className="street-sign" style={{ left: `${middle / 8.2}%` }} onClick={() => onPick(i + 1)} key={middle}>
                {BRANCHES[i + 1].name}
                <Average value={BRANCHES[i + 1].average} size={20} />
              </button>
            ))}
          {guests.map(([stars, words]) => (
            <div className="street-guest" key={words}>
              <Rating count={stars} size={17} />
              {words}
            </div>
          ))}
          <p className="street-says" aria-live="polite">
            {average && <Average value={average} size={26} />}
            {says}
          </p>
        </div>
      </div>
      <div className="laptop-foot" />
    </div>
  );
}
