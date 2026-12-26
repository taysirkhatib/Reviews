// THE COFFEE MACHINE THAT MEASURES: the guests' stars go in at the top, one score per question comes out below.
// results: { question, score, gain } for each glass. level: how far it is from last month (0) to this month (1), when the second
// barista comes.
import { archPath, Lamp, Paint, PaperCup, Shade, Star } from "../../ui/drawing.jsx";
import { PATHS } from "../../ui/icons.js";

const PLACES = [200, 380, 560]; // the middles of the three glasses
const FULL = 226; // how high the coffee stands with five stars
const PER_STAR = 22; // and how much lower with one star less

const GLASS = "M-47 216H47L41 312a6 6 0 0 1-6 6H-35a6 6 0 0 1-6-6z";
const HOPPER = "M306 12H454L424 88H336z";

// the stars in the hopper: [x, y, size, how far it is turned]
const STARS = [
  [322, 66, 24, 8],
  [344, 72, 26, -14],
  [369, 70, 25, 12],
  [393, 73, 26, -6],
  [416, 66, 23, 16],
  [314, 44, 25, -10],
  [337, 48, 26, 18],
  [362, 46, 27, -4],
  [388, 49, 25, 20],
  [412, 45, 26, -16],
  [435, 43, 23, 6],
  [326, 24, 24, 14],
  [352, 26, 25, -18],
  [378, 24, 26, 6],
  [404, 26, 25, -8],
  [428, 23, 24, 12],
];

const Paints = () => (
  <defs>
    <Paint id="paint-star" stops={[[0, "gold-light"], [1, "gold"]]} />
    <Paint id="paint-steel-bar" stops={[[0, "white"], [0.5, "steel-light"], [1, "steel"]]} />
    <Paint id="paint-espresso" stops={[[0, "brand"], [1, "wood-1"]]} />
    <Paint id="paint-machine" stops={[[0, "brass"], [0.35, "brand-light"], [1, "wood-4"]]} />
    <Paint id="paint-machine-back" stops={[[0, "ink"], [1, "wood-2"]]} />
    <Paint id="paint-counter" stops={[[0, "wood-5"], [1, "wood-4"]]} />
    <Paint id="paint-window" stops={[[0, "gold-tint"], [1, "tint-strong"]]} />
    <clipPath id="machine-glass">
      <path d={GLASS} />
    </clipPath>
    <clipPath id="machine-hopper">
      <path d={HOPPER} />
    </clipPath>
  </defs>
);

const HangingLamp = ({ x }) => (
  <>
    <circle cx={x} cy="150" r="74" fill="url(#paint-glow)" opacity=".75" />
    <Lamp x={x} y={130} size={1.24} />
  </>
);

// A barista behind the machine, looking down at the work
const Barista = ({ x, y, shirt, fold, apron, skin, neck, children }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-44 14C-45-28-36-50-13-57H13C36-50 45-28 44 14z" fill={`var(--${shirt})`} />
    <path d="M15-56C36-50 45-28 44 14H26C29-14 27-38 15-56z" fill={`var(--${fold})`} />
    <path
      d="M-21 14V-31C-21-37-17-40-13-40L-10-57H-5C-4-46 4-46 5-57H10L13-40C17-40 21-37 21-31V14z"
      fill={`var(--${apron})`}
    />
    <rect x="-8.5" y="-73" width="17" height="22" rx="7.5" fill={`var(--${neck})`} />
    <path d="M-16-90C-16-108 16-108 16-90 16-75 9.5-65 0-65S-16-75-16-90z" fill={`var(--${skin})`} />
    {children}
  </g>
);

const FirstBarista = () => (
  <Barista x={228} y={122} shirt="white" fold="line-strong" apron="brand" skin="skin-light" neck="brand-soft">
    <path
      d="M-18-87C-22-111-7-116 2-115 17-114 22-103 18-87 16-93 14-98 9-101 0-97-10-98-14-100-16-96-17-92-18-87z"
      fill="var(--wood-1)"
    />
  </Barista>
);

const SecondBarista = () => (
  <Barista x={532} y={128} shirt="tint-strong" fold="stone-line" apron="wood-1" skin="skin-tan" neck="wood-6">
    <circle cy="-118" r="10.5" fill="var(--night-light)" />
    <path
      d="M-18-84C-23-109-10-116 1-116 14-116 23-108 18-84 17-95 12-102 0-103-12-102-17-95-18-84z"
      fill="var(--night-light)"
    />
    <path d="M-3-127C-8-124-9-118-7-113" fill="none" stroke="var(--wood-5)" strokeWidth="2.2" strokeLinecap="round" />
  </Barista>
);

const Sign = () => (
  <>
    <path d="M572 24L558 31 572 38z" fill="var(--brand)" />
    <rect x="570" y="12" width="148" height="36" rx="18" fill="var(--brand)" />
    <text x="644" y="35.5" textAnchor="middle" fontSize="15.5" fontWeight="700" fill="var(--white)">
      One more barista
    </text>
  </>
);

const Hopper = () => (
  <>
    <path d={HOPPER} fill="var(--white)" opacity=".62" />
    <g clipPath="url(#machine-hopper)">
      {STARS.map(([x, y, size, turned]) => (
        <path
          key={`${x} ${y}`}
          transform={`translate(${x} ${y}) rotate(${turned}) scale(${size / 24}) translate(-12 -12)`}
          d={PATHS.star}
          fill="url(#paint-star)"
          stroke="var(--brass)"
          strokeWidth=".9"
          strokeLinejoin="round"
        />
      ))}
      <path d="M306 12H330L352 88H336z" fill="var(--white)" opacity=".5" />
    </g>
    <path d={HOPPER} fill="none" stroke="var(--switch-off)" strokeWidth="2" strokeLinejoin="round" />
    <rect x="300" y="5" width="160" height="9" rx="4.5" fill="var(--wood-2)" />
    <rect x="300" y="5" width="160" height="3" rx="1.5" fill="var(--wood-5)" />
    <rect x="330" y="86" width="100" height="10" rx="4" fill="var(--wood-2)" />
  </>
);

// The rail on top of the machine, and the cups that wait there
const CupsOnTop = () => (
  <>
    <path d="M108 88H318M442 88H652" stroke="var(--wood-6)" strokeWidth="3" strokeLinecap="round" />
    <path
      d="M112 88V102M160 88V102M208 88V102M256 88V102M304 88V102M456 88V102M504 88V102M552 88V102M600 88V102M648 88V102"
      stroke="var(--wood-6)"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <PaperCup x={134} y={102} band />
    <PaperCup x={172} y={102} band />
    <PaperCup x={153} y={77} color="wood-4" shade="wood-2" band />
    <PaperCup x={600} y={102} color="wood-4" shade="wood-2" band />
    <PaperCup x={638} y={102} color="wood-4" shade="wood-2" band />
    <PaperCup x={619} y={77} band />
  </>
);

const Body = ({ ratings }) => (
  <>
    <rect x="122" y="170" width="516" height="150" fill="url(#paint-machine-back)" />
    <path d="M104 150H130V322H104z" fill="url(#paint-machine)" />
    <path d="M630 150H656V322H630z" fill="var(--wood-4)" />
    <rect x="90" y="100" width="580" height="76" rx="18" fill="url(#paint-machine)" />
    <path d="M108 104H652a14 14 0 0 1 13 9C520 108 240 108 95 113a14 14 0 0 1 13-9z" fill="var(--lamp)" opacity=".55" />
    <rect x="96" y="168" width="568" height="9" rx="4" fill="url(#paint-steel-bar)" />
    <circle cx="140" cy="137" r="21" fill="var(--wood-2)" />
    <circle cx="140" cy="137" r="17" fill="var(--ground)" />
    <path d="M129 143a12 12 0 0 1 22 0" fill="none" stroke="var(--copper)" strokeWidth="3" strokeLinecap="round" />
    <path d="M140 141L147 131" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="620" cy="137" r="19" fill="var(--wood-1)" />
    <circle cx="620" cy="137" r="15" fill="var(--wood-2)" />
    <rect x="617.5" y="123" width="5" height="15" rx="2.5" fill="var(--brass-light)" />
    <rect x="294" y="116" width="172" height="42" rx="12" fill="var(--ink)" />
    <rect x="294.6" y="116.6" width="170.8" height="40.8" rx="11.4" fill="none" stroke="var(--peach)" strokeWidth="1.2" opacity=".6" />
    <text x="380" y="143.5" textAnchor="middle" fontSize="17.5" fontWeight="700" fill="var(--lamp-pale)">
      {ratings} ratings
    </text>
  </>
);

const Spout = () => (
  <>
    <rect x="-27" y="176" width="54" height="12" rx="3" fill="url(#paint-steel-bar)" />
    <rect x="-21" y="187" width="42" height="12" rx="3" fill="var(--steel-light)" />
    <rect x="-21" y="187" width="42" height="4" rx="2" fill="var(--white)" opacity=".8" />
    <path d="M-11 199H11L7 209H-7z" fill="var(--steel-dark)" />
    <rect x="-8" y="182" width="16" height="20" rx="8" fill="var(--ink)" />
    <rect x="-5" y="185" width="5" height="10" rx="2.5" fill="var(--wood-3)" />
  </>
);

// A glass with a mark for every star
const Glass = ({ score }) => (
  <>
    <path d={GLASS} fill="var(--ground)" opacity=".9" />
    <rect x="-2" y="206" width="4" height="108" fill="var(--wood-4)" />
    <g clipPath="url(#machine-glass)">
      <g transform={`translate(0 ${(5 - score) * PER_STAR})`}>
        <rect x="-50" y={FULL} width="100" height="104" fill="url(#paint-espresso)" />
        <ellipse cy={FULL} rx="46" ry="5" fill="var(--lamp-low)" />
        <rect x="-50" y={FULL} width="100" height="7" fill="var(--brass)" />
      </g>
      <path d="M-40 218H-29L-27 316H-34z" fill="var(--white)" opacity=".34" />
    </g>
    <path d={GLASS} fill="none" stroke="var(--white)" strokeWidth="3.4" strokeLinejoin="round" />
    <path d={GLASS} fill="none" stroke="var(--switch-off)" strokeWidth="1.1" strokeLinejoin="round" />
    <path d="M44 226h-19M42.7 248h-13M41.4 270h-13M40.1 292h-13" stroke="var(--wood-2)" strokeWidth="2.4" strokeLinecap="round" />
  </>
);

const Counter = () => (
  <>
    <rect x="100" y="318" width="560" height="18" rx="5" fill="var(--wood-1)" />
    <rect x="100" y="318" width="560" height="4" rx="2" fill="var(--steel-light)" />
    <path d="M126 329H634" stroke="var(--wood-3)" strokeWidth="3" strokeLinecap="round" strokeDasharray="16 9" />
    <rect x="10" y="336" width="740" height="16" rx="6" fill="var(--brand-soft)" />
    <rect x="10" y="336" width="740" height="5" rx="2.5" fill="var(--peach-light)" />
    <rect x="24" y="352" width="712" height="94" fill="url(#paint-counter)" />
    <rect x="24" y="352" width="712" height="9" fill="var(--ink)" opacity=".2" />
    {PLACES.map((x) => (
      <g transform={`translate(${x})`} key={x}>
        <rect x="-80" y="366" width="160" height="72" rx="9" fill="var(--brand-dark)" />
        <path d="M-70 438H72a8 8 0 0 0 8-8V376" fill="none" stroke="var(--white)" strokeWidth="1.2" strokeLinecap="round" opacity=".22" />
      </g>
    ))}
    <rect x="34" y="446" width="692" height="9" rx="2" fill="var(--wood-1)" />
  </>
);

// On the counter, under its glass
const Result = ({ question, score, gain }) => (
  <>
    <text x="-62" y="396" fontSize="17" fontWeight="600" fill="var(--lamp-pale)">
      {question}
    </text>
    <text x="-63" y="431" fontSize="38" fontWeight="800" letterSpacing="-1.6" fill="var(--white)">
      {score.toFixed(1)}
    </text>
    <Star x={0} y={405} size={26} />
    <text x="62" y="396" textAnchor="end" fontSize="16" fontWeight="700" fill="var(--gold-light)">
      {gain}
    </text>
  </>
);

export default function Machine({ ratings, results, month, level }) {
  return (
    <svg className="machine" viewBox="0 0 760 462" aria-hidden="true">
      <Paints />
      <path d={archPath(380, 284, 310, 336)} fill="url(#paint-window)" />
      <g fill="none" stroke="var(--brand-soft)" strokeWidth="1.3">
        <path d={archPath(380, 296, 310, 336)} opacity=".7" />
        <path d={archPath(380, 310, 310, 336)} opacity=".45" />
      </g>
      <g className="machine-lamps">
        <HangingLamp x={22} />
        <HangingLamp x={738} />
      </g>
      <FirstBarista />
      <g transform={`translate(0 ${116 * (1 - level)})`}>
        <SecondBarista />
      </g>
      <g className="machine-sign" style={{ opacity: month }}>
        <Sign />
      </g>
      <Shade x={380} y={458} rx={380} ry={9} />
      <Hopper />
      <CupsOnTop />
      <Body ratings={ratings} />
      {results.map(({ question, score }, i) => (
        <g transform={`translate(${PLACES[i]})`} key={question}>
          <Spout />
          <Glass score={score} />
        </g>
      ))}
      <Counter />
      <g className="machine-results">
        {results.map((result, i) => (
          <g transform={`translate(${PLACES[i]})`} key={result.question}>
            <Result {...result} />
          </g>
        ))}
      </g>
    </svg>
  );
}
