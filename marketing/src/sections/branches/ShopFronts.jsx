// THE BRANCHES AS SMALL SHOP FRONTS, 148 wide and standing on y = 100: a signpost to all of them, then Hamra, Verdun and Jounieh
import { Paint, Shade } from "../../ui/drawing.jsx";

export const WindowLight = () => <Paint id="paint-window-light" stops={[[0, "lamp-pale"], [1, "brass-light"]]} />;

const LIT = "url(#paint-window-light)";

const Window = ({ x, y, width, height }) => (
  <>
    <rect x={x - 3} y={y - 3} width={width + 6} height={height + 6} rx="2" fill="var(--wood-2)" />
    <rect x={x} y={y} width={width} height={height} fill={LIT} />
    <path d={`M${x} ${y}h${width * 0.36}l${width * -0.3} ${height}h${width * -0.06}z`} fill="var(--white)" opacity=".35" />
  </>
);

const Door = ({ x, width, height, color = "wood-4" }) => (
  <>
    <rect x={x} y={100 - height} width={width} height={height} rx="2" fill={`var(--${color})`} />
    <rect x={x + 4} y={105 - height} width={width - 8} height={height * 0.52} rx="1.5" fill={LIT} />
    <circle cx={x + width - 5} cy={100 - height * 0.34} r="1.8" fill="var(--brass-light)" />
    <rect x={x - 4} y="96" width={width + 8} height="5" rx="1.5" fill="var(--brand-soft)" />
  </>
);

// eight stripes, every second one light
function Awning({ x, y, width, height, color }) {
  const stripe = width / 8;
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          d={`M${x + i * stripe} ${y}h${stripe}v${height}a${stripe / 2} ${stripe / 2} 0 0 1 ${-stripe} 0z`}
          fill={`var(--${i % 2 ? "page" : color})`}
        />
      ))}
      <rect x={x} y={y} width={width} height="3" fill="var(--ink)" opacity=".16" />
    </>
  );
}

const CupSign = ({ x, y, color }) => (
  <g transform={`translate(${x} ${y}) scale(.6)`} fill="none" stroke={`var(--${color})`} strokeWidth="2">
    <path d="M-9-7H7V1a6 6 0 0 1-6 6H-3a6 6 0 0 1-6-6z" fill={`var(--${color})`} stroke="none" />
    <path d="M7-5h3a3.5 3.5 0 0 1 0 7H6M-4-14q-2 2 0 4M2-14q-2 2 0 4" strokeLinecap="round" />
  </g>
);

const Board = ({ y, color, ink = "ink", toLeft, children }) => (
  <g transform={`translate(74 ${y})`}>
    <g transform={toLeft ? "scale(-1 1)" : undefined}>
      <path d="M-40 0H38L50 10 38 20H-40z" fill={`var(--${color})`} />
      <path d="M-40 0H38L40 3H-40z" fill="var(--white)" opacity=".28" />
    </g>
    <text x={toLeft ? -1 : 1} y="14.5" textAnchor="middle" fontSize="12.5" fontWeight="700" fill={`var(--${ink})`}>
      {children}
    </text>
  </g>
);

const Signpost = () => (
  <>
    <Shade x={74} y={101} rx={46} ry={5} />
    <rect x="70" y="6" width="8" height="94" rx="3" fill="var(--wood-4)" />
    <rect x="70" y="6" width="3" height="94" rx="1.5" fill="var(--brand-soft)" />
    <circle cx="74" cy="5" r="5.5" fill="var(--wood-2)" />
    <Board y={14} color="copper">
      Hamra
    </Board>
    <Board y={38} color="wood-2" ink="white" toLeft>
      Verdun
    </Board>
    <Board y={62} color="wood-8">
      Jounieh
    </Board>
    <path d="M56 100C58 92 66 90 74 90S90 92 92 100z" fill="var(--wood-6)" />
  </>
);

const Hamra = () => (
  <>
    <Shade x={74} y={101} rx={72} ry={5} />
    <rect x="14" y="20" width="120" height="80" fill="var(--tint-strong)" />
    <rect x="108" y="20" width="26" height="80" fill="var(--stone-line)" />
    <rect x="10" y="14" width="128" height="9" rx="2" fill="var(--brand-light)" />
    <rect x="10" y="14" width="128" height="3" rx="1.5" fill="var(--brass)" />
    <rect x="46" y="25" width="56" height="17" rx="8.5" fill="var(--wood-2)" />
    <CupSign x={74} y={35.5} color="lamp" />
    <Window x={24} y={62} width={60} height={27} />
    <Door x={96} width={28} height={38} />
    <Awning x={16} y={45} width={116} height={11} color="copper" />
  </>
);

const Verdun = () => (
  <>
    <Shade x={74} y={101} rx={70} ry={5} />
    <rect x="20" y="8" width="108" height="92" fill="var(--brand)" />
    <rect x="104" y="8" width="24" height="92" fill="var(--wood-4)" />
    <rect x="16" y="3" width="116" height="8" rx="2" fill="var(--wood-2)" />
    <rect x="16" y="3" width="116" height="2.6" rx="1.3" fill="var(--wood-6)" />
    {[34, 64, 94].map((x) => (
      <Window x={x} y={17} width={20} height={19} key={x} />
    ))}
    <Window x={28} y={62} width={26} height={28} />
    <Window x={94} y={62} width={26} height={28} />
    <Door x={60} width={28} height={40} color="wood-1" />
    <Awning x={22} y={44} width={104} height={11} color="wood-1" />
  </>
);

const Jounieh = () => (
  <>
    <Shade x={74} y={101} rx={70} ry={5} />
    <path d="M18 100V34a56 26 0 0 1 112 0V100z" fill="var(--wood-8)" />
    <path d="M106 100V15.5C120 19 130 26 130 34V100z" fill="var(--wood-7)" />
    <path d="M18 34a56 26 0 0 1 112 0" fill="none" stroke="var(--brand-light)" strokeWidth="5" />
    <circle cx="74" cy="28" r="11.5" fill="var(--brand)" />
    <CupSign x={73} y={31} color="gold-tint" />
    <path d="M28 92V72a14 14 0 0 1 28 0V92zM98 92V72a11 11 0 0 1 22 0V92z" fill="var(--wood-2)" />
    <path d="M31 92V72a11 11 0 0 1 22 0V92zM101 92V72a8 8 0 0 1 16 0V92z" fill={LIT} />
    <Door x={66} width={26} height={36} />
    <Awning x={26} y={46} width={96} height={9} color="brand-light" />
  </>
);

// in the order of WEEK (numbers.js)
export const FRONTS = [Signpost, Hamra, Verdun, Jounieh];
