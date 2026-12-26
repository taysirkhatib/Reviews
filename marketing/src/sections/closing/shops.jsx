// THE FIVE SHOPS OF THE STREET, on the floor at y = 440: a café, a bakery, a restaurant, a burger place and a pizzeria
import { archPath } from "../../ui/drawing.jsx";
import { PATHS } from "../../ui/icons.js";

/* ---------- what they share ---------- */

// A window's glass, what stands behind it, and the light on it
export const Glass = ({ x, y, width, height, color = "peach-light", children }) => (
  <>
    <rect x={x} y={y} width={width} height={height} fill={`var(--${color})`} />
    {children}
    <path
      d={`M${x} ${y + height * 0.55}L${x + width * 0.55} ${y}H${x + width * 0.8}L${x} ${y + height * 0.95}z`}
      fill="var(--white)"
      opacity=".38"
    />
  </>
);

export function Awning({ x, y, width, height, stripes, color = "brand", light = "white" }) {
  const stripe = width / stripes;
  return (
    <>
      <rect x={x} y={y + height} width={width} height="12" fill="var(--ink)" opacity=".12" />
      {Array.from({ length: stripes }, (_, i) => (
        <path
          key={i}
          d={`M${x + i * stripe} ${y}h${stripe}v${height}a${stripe / 2} ${stripe * 0.34} 0 0 1 ${-stripe} 0z`}
          fill={`var(--${i % 2 ? light : color})`}
        />
      ))}
      <rect x={x - 5} y={y - 6} width={width + 10} height="9" rx="4" fill={`var(--${color})`} />
    </>
  );
}

// An arched door or window; x is its left side
const Arch = ({ x, y, width, height, color, opacity }) => (
  <path d={`${archPath(x + width / 2, width / 2, y + width / 2, y + height)}z`} fill={`var(--${color})`} opacity={opacity} />
);

const Step = ({ x, width }) => <rect x={x} y="438" width={width} height="4" fill="var(--line-strong)" />;

const HangingLamp = ({ x, y, cord }) => (
  <>
    <path d={`M${x} ${y - 8 - cord}v${cord}`} stroke="var(--ink)" strokeWidth="1.5" />
    <path d={`M${x - 8} ${y}a8 8 0 0 1 16 0z`} fill="var(--brand)" />
  </>
);

// The shop's name in English and Arabic. dot: how far right the dot between them stands. children: a drawing instead of an icon
function Sign({ x, y, width, height = 40, round = 20, isLight, icon, name, size = 17, dot, arabic, children }) {
  const [board, edge, ink, arabicInk] = isLight ? ["page", "brand-soft", "ink", "brand"] : ["brand", "brand", "page", "peach-light"];
  const middle = y + height / 2;
  return (
    <>
      <rect x={x} y={y} width={width} height={height} rx={round} fill={`var(--${board})`} stroke={`var(--${edge})`} strokeWidth="2.5" />
      {icon ? (
        <path
          transform={`translate(${x + 12} ${middle - 12})`}
          d={PATHS[icon]}
          fill="none"
          stroke={`var(--${arabicInk})`}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <g transform={`translate(${x + 13} ${middle})`}>{children}</g>
      )}
      <text x={x + 43} y={middle + 6} fontSize={size} fontWeight="800" fill={`var(--${ink})`}>
        {name}
      </text>
      <circle cx={x + dot} cy={middle} r="2.5" fill="var(--brand-soft)" />
      <text x={x + width - 14} y={middle + 6} textAnchor="end" fontSize="16" fontWeight="700" fill={`var(--${arabicInk})`}>
        {arabic}
      </text>
    </>
  );
}

/* ---------- the shops, from left to right ---------- */

const DriveThruWindow = () => (
  <>
    <path d="M132 344H232L224 360H140z" fill="var(--brand)" />
    <rect x="132" y="340" width="100" height="6" rx="3" fill="var(--brand-light)" />
    <text x="182" y="356" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="var(--page)">
      Drive-thru
    </text>
    <rect x="146" y="364" width="72" height="58" rx="6" fill="var(--ink)" />
    <Glass x={152} y={370} width={60} height={46}>
      <circle cx="182" cy="386" r="7" fill="var(--brand)" />
      <path d="M168 416Q168 398 182 398Q196 398 196 416z" fill="var(--brand)" />
    </Glass>
    <rect x="140" y="420" width="84" height="6" rx="2" fill="var(--brand-soft)" />
  </>
);

export const Cafe = () => (
  <>
    <rect x="120" y="210" width="320" height="230" fill="var(--tint-strong)" />
    <rect x="120" y="210" width="6" height="230" fill="var(--peach-light)" />
    <rect x="424" y="210" width="16" height="230" fill="var(--brand-soft)" />
    <rect x="120" y="214" width="320" height="8" fill="var(--ink)" opacity=".12" />
    <rect x="112" y="196" width="336" height="18" rx="4" fill="var(--brand)" />
    <rect x="112" y="196" width="336" height="4" rx="2" fill="var(--brand-light)" />
    <Sign x={196} y={230} width={164} height={42} isLight icon="coffee" name="Café" dot={94} arabic="مقهى" />
    <DriveThruWindow />
    <Awning x={236} y={292} width={120} height={22} stripes={5} light="page" />
    <rect x="240" y="326" width="112" height="94" rx="6" fill="var(--ink)" />
    <Glass x={246} y={332} width={100} height={82}>
      <HangingLamp x={272} y={352} cord={12} />
      <HangingLamp x={322} y={352} cord={12} />
      <rect x="246" y="396" width="100" height="18" fill="var(--brand-soft)" />
      <rect x="258" y="386" width="9" height="10" rx="2" fill="var(--white)" />
      <rect x="272" y="388" width="9" height="8" rx="2" fill="var(--white)" />
      <rect x="306" y="370" width="30" height="26" rx="3" fill="var(--brand-dark)" />
      <path d="M315 388v6M327 388v6" stroke="var(--ink)" strokeWidth="4" />
    </Glass>
    <rect x="236" y="420" width="120" height="6" rx="2" fill="var(--brand-soft)" />
    <Arch x={366} y={340} width={44} height={100} color="brand-dark" />
    <Arch x={372} y={346} width={32} height={92} color="peach-light" />
    <rect x="374" y="380" width="28" height="12" rx="3" fill="var(--page)" />
    <text x="388" y="389" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="var(--brand)">
      Open
    </text>
    <circle cx="399" cy="406" r="2.5" fill="var(--page)" />
    <Step x={360} width={56} />
  </>
);

const Bread = ({ x }) => (
  <>
    <ellipse cx={x} cy="329" rx="13" ry="7" fill="var(--brand-soft)" />
    <path d={`M${x - 6} 327l3-3M${x} 327l3-3M${x + 6} 327l3-3`} stroke="var(--tint-strong)" strokeWidth="1.6" />
  </>
);

export const Bakery = () => (
  <>
    <path d="M488 194L640 112L792 194z" fill="var(--brand-dark)" />
    <path d="M488 194L640 112V121L500 196z" fill="var(--brand-light)" />
    <rect x="718" y="124" width="24" height="46" fill="var(--brand-dark)" />
    <rect x="713" y="118" width="34" height="8" rx="2" fill="var(--ink)" />
    <Smoke x={732} y={102} />
    <circle cx="640" cy="160" r="20" fill="var(--page)" stroke="var(--brand)" strokeWidth="4" />
    <path d="M640 142V178M622 160H658" stroke="var(--brand)" strokeWidth="3" />
    <rect x="500" y="192" width="280" height="248" fill="var(--tint)" />
    <rect x="764" y="192" width="16" height="248" fill="var(--tint-strong)" />
    <rect x="496" y="192" width="288" height="8" fill="var(--ink)" opacity=".1" />
    <Sign x={552} y={208} width={184} icon="cake" name="Bakery" dot={116} arabic="مخبز" />
    <Awning x={524} y={262} width={232} height={22} stripes={8} />
    <rect x="530" y="298" width="150" height="100" rx="6" fill="var(--ink)" />
    <Glass x={536} y={304} width={138} height={88} color="ground">
      <path d="M536 338h138M536 368h138" stroke="var(--brand-soft)" strokeWidth="4" />
      {[552, 584, 616, 650].map((x) => (
        <Bread x={x} key={x} />
      ))}
      <path d="M543 364q13-16 26 0q-13-6-26 0zM577 364q13-16 26 0q-13-6-26 0zM637 364q13-16 26 0q-13-6-26 0z" fill="var(--brand-soft)" />
      <rect x="604" y="372" width="30" height="18" fill="var(--peach)" />
      <rect x="604" y="372" width="30" height="5" fill="var(--white)" />
      <circle cx="619" cy="368" r="3" fill="var(--red)" />
    </Glass>
    <rect x="524" y="398" width="162" height="6" rx="2" fill="var(--tint-strong)" />
    <rect x="696" y="318" width="52" height="122" rx="4" fill="var(--brand)" />
    <Glass x={704} y={328} width={36} height={60} color="ground" />
    <circle cx="740" cy="402" r="3" fill="var(--page)" />
    <rect x="704" y="420" width="36" height="12" rx="2" fill="var(--brand-dark)" />
    <Step x={690} width={64} />
  </>
);

// upstairs: a tall window with a cross
const TallWindow = ({ x }) => (
  <>
    <Arch x={x} y={178} width={52} height={94} color="brand" />
    <Arch x={x + 5} y={183} width={42} height={86} color="peach-light" />
    <path d={`M${x + 26} 190V269M${x + 5} 222H${x + 47}`} stroke="var(--brand)" strokeWidth="3" />
  </>
);

const PlantPot = ({ x }) => (
  <>
    <rect x={x} y="236" width="16" height="12" rx="2" fill="var(--brand)" />
    <circle cx={x + 8} cy="230" r="10" fill="var(--brand-soft)" />
    <circle cx={x + 3} cy="225" r="6" fill="var(--tint-strong)" />
  </>
);

// downstairs: a table window with flowers in front
const DiningWindow = ({ x }) => (
  <>
    <Arch x={x} y={360} width={60} height={62} color="brand" />
    <Arch x={x + 6} y={366} width={48} height={56} color="peach-light" />
    <HangingLamp x={x + 30} y={388} cord={14} />
    <rect x={x - 4} y="422" width="68" height="10" rx="3" fill="var(--brand)" />
    {["peach", "copper", "page", "peach", "copper"].map((color, i) => (
      <circle cx={x + 10 + i * 11.5} cy="420" r="5" fill={`var(--${color})`} key={i} />
    ))}
  </>
);

export const Restaurant = () => (
  <>
    <rect x="840" y="150" width="300" height="290" fill="var(--sand)" />
    <rect x="1124" y="150" width="16" height="290" fill="var(--line-strong)" />
    <path d="M846 176H1124M846 198H1124M846 220H1124M846 242H1124M846 316H1124M846 338H1124" stroke="var(--line-strong)" strokeWidth="1.5" />
    <rect x="840" y="154" width="300" height="7" fill="var(--ink)" opacity=".08" />
    <rect x="832" y="138" width="316" height="16" rx="4" fill="var(--line-strong)" />
    <rect x="832" y="138" width="316" height="4" rx="2" fill="var(--sand)" />
    {[896, 964, 1032].map((x) => (
      <TallWindow x={x} key={x} />
    ))}
    <rect x="884" y="248" width="212" height="4" rx="2" fill="var(--ink)" />
    <path d="M887 262h202" stroke="var(--ink)" strokeWidth="20" strokeDasharray="1.8 8.2" />
    <rect x="880" y="272" width="220" height="8" rx="2" fill="var(--line-strong)" />
    <PlantPot x={888} />
    <PlantPot x={1076} />
    <rect x="840" y="292" width="300" height="8" fill="var(--line-strong)" />
    <Sign x={888} y={306} width={204} round={8} icon="food" name="Restaurant" size={15.5} dot={138} arabic="مطعم" />
    <Arch x={964} y={356} width={52} height={84} color="brand-dark" />
    <Arch x={970} y={362} width={40} height={78} color="peach-light" />
    <circle cx="1003" cy="404" r="2.5" fill="var(--brand-dark)" />
    <DiningWindow x={880} />
    <DiningWindow x={1040} />
    <rect x="946" y="368" width="8" height="12" rx="2" fill="var(--peach-light)" />
    <rect x="1026" y="368" width="8" height="12" rx="2" fill="var(--peach-light)" />
    <Step x={958} width={64} />
  </>
);

// 58 wide, 50 high
const Burger = ({ x, y, size }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M5 21C5 7 16 3 29 3S53 7 53 21C40 23.5 18 23.5 5 21z" fill="var(--brass)" />
    <path d="M42 5C49 8 53 13 53 21 48 22 43 22.5 38 22.7 44 17 45 11 42 5z" fill="var(--copper)" />
    <path d="M17 12h2M26 8.5h2M36 11h2M29 15h2M21 17.5h2M39 17h2" stroke="var(--lamp-pale)" strokeWidth="2.2" strokeLinecap="round" />
    <rect x="3" y="22" width="52" height="5.5" rx="2.7" fill="var(--red-light)" />
    <rect x="3" y="29" width="52" height="9.5" rx="4.5" fill="var(--wood-2)" />
    <path d="M4 27.5H54L46 34.5 39 29 30 36 21 29 12 34.5z" fill="var(--gold)" />
    <path d="M5 39.5H53V43A7 7 0 0 1 46 50H12A7 7 0 0 1 5 43z" fill="var(--brass)" />
    <path d="M41 39.5H53V43A7 7 0 0 1 46 50H36C40 48 41 44 41 39.5z" fill="var(--copper)" />
  </g>
);

export const Burgers = () => (
  <>
    <path d="M1200 440V262a40 40 0 0 1 40-40H1460V440z" fill="var(--brand-dark)" />
    <path d="M1200 440V262a40 40 0 0 1 40-40H1460V228H1240a34 34 0 0 0-34 34V440z" fill="var(--brand-light)" />
    <rect x="1444" y="228" width="16" height="212" fill="var(--ink)" opacity=".35" />
    <circle cx="1244" cy="264" r="18" fill="var(--page)" />
    <Burger x={1231.5} y={252.5} size={0.43} />
    <text x="1272" y="272" fontSize="21" fontWeight="800" fill="var(--page)">
      Burgers
    </text>
    <text x="1414" y="272" textAnchor="end" fontSize="19" fontWeight="700" fill="var(--peach)">
      برغر
    </text>
    <circle cx="1290" cy="354" r="54" fill="var(--page)" />
    <circle cx="1290" cy="354" r="46" fill="var(--peach-light)" />
    <Burger x={1253} y={324} size={1.28} />
    <path d="M1258 342a36 36 0 0 1 24-26" fill="none" stroke="var(--white)" strokeWidth="5" strokeLinecap="round" opacity=".7" />
    <rect x="1340" y="414" width="22" height="26" rx="3" fill="var(--page)" />
    <circle cx="1351" cy="404" r="12" fill="var(--brand-soft)" />
    <circle cx="1358" cy="396" r="7" fill="var(--tint-strong)" />
    <Arch x={1374} y={330} width={52} height={110} color="peach" />
    <Arch x={1382} y={338} width={36} height={96} color="white" opacity=".55" />
    <circle cx="1412" cy="392" r="3" fill="var(--brand-dark)" />
    <Step x={1368} width={64} />
  </>
);

// x and y: its middle
const Pizza = ({ x, y, size }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <circle r="25" fill="var(--brass)" />
    <circle r="21" fill="var(--gold-light)" />
    <path d="M0 0V-21M0 0L20 7M0 0L-16 13" stroke="var(--brass)" strokeWidth="1.4" />
    <path
      d="M-9-9h0M7-11h0M13 2h0M1 4h0M-12 5h0M2 16h0"
      stroke="var(--red-light)"
      strokeWidth="8.6"
      strokeLinecap="round"
    />
  </g>
);

export const Pizzeria = () => (
  <>
    <rect x="1706" y="122" width="28" height="44" fill="var(--brand)" />
    <rect x="1724" y="122" width="10" height="44" fill="var(--wood-2)" />
    <rect x="1700" y="116" width="40" height="9" rx="2" fill="var(--wood-2)" />
    <Smoke x={1722} y={100} />
    <rect x="1520" y="176" width="250" height="264" fill="var(--sand)" />
    <rect x="1520" y="176" width="6" height="264" fill="var(--ground)" />
    <rect x="1754" y="176" width="16" height="264" fill="var(--line-strong)" />
    <rect x="1512" y="162" width="266" height="18" rx="4" fill="var(--brand-soft)" />
    <rect x="1512" y="162" width="266" height="4" rx="2" fill="var(--tint-strong)" />
    <rect x="1520" y="180" width="250" height="7" fill="var(--ink)" opacity=".08" />
    {[1548, 1622, 1696].map((x) => (
      <g key={x}>
        <rect x={x} y="200" width="46" height="58" rx="4" fill="var(--brand-soft)" />
        <Glass x={x + 5} y={205} width={36} height={48} />
        <path d={`M${x + 23} 205V253M${x + 5} 228H${x + 41}`} stroke="var(--brand-soft)" strokeWidth="2.6" />
        <rect x={x - 4} y="258" width="54" height="6" rx="2" fill="var(--line-strong)" />
      </g>
    ))}
    <rect x="1520" y="276" width="250" height="6" fill="var(--line-strong)" />
    <Sign x={1556} y={290} width={178} round={8} isLight name="Pizza" dot={104} arabic="بيتزا">
      <Pizza x={13} y={0} size={0.46} />
    </Sign>
    <Awning x={1536} y={340} width={150} height={18} stripes={6} color="brand-soft" light="page" />
    <rect x="1540" y="368" width="142" height="60" rx="5" fill="var(--ink)" />
    <Glass x={1546} y={373} width={130} height={50} color="ground">
      <rect x="1546" y="412" width="130" height="11" fill="var(--brand-soft)" />
      <rect x="1546" y="412" width="130" height="3" fill="var(--brand-light)" />
      {[1571, 1611, 1651].map((x) => (
        <Pizza x={x} y={395} size={0.68} key={x} />
      ))}
    </Glass>
    <rect x="1534" y="428" width="154" height="6" rx="2" fill="var(--line-strong)" />
    <rect x="1702" y="346" width="44" height="94" rx="4" fill="var(--brand)" />
    <Glass x={1709} y={354} width={30} height={56} color="ground" />
    <circle cx="1740" cy="418" r="2.6" fill="var(--page)" />
    <Step x={1696} width={56} />
  </>
);

// from the chimneys of the two ovens
function Smoke({ x, y }) {
  return (
    <g fill="var(--white)">
      <circle cx={x} cy={y} r="7" opacity=".75" />
      <circle cx={x + 10} cy={y - 15} r="9" opacity=".6" />
      <circle cx={x + 25} cy={y - 32} r="11" opacity=".45" />
    </g>
  );
}
