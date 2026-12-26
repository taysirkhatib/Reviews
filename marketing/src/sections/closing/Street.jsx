// THE STREET: five shops, each with a code to scan outside, and a car that drives past. 1900 wide; the page shows its middle.
import { Awning, Bakery, Burgers, Cafe, Glass, Pizzeria, Restaurant } from "./shops.jsx";
import { QrCode } from "../../ui/drawing.jsx";

// the pale houses behind: [left side, width, top]
const FAR_HOUSES = [
  [0, 120, 196],
  [430, 74, 168],
  [770, 76, 146],
  [1128, 80, 186],
  [1450, 66, 170],
  [1772, 130, 190],
];

// its windows: dashed lines, one per column
function FarHouse({ x, width, top }) {
  const columns = Array.from({ length: Math.floor((width - 15) / 22) + 1 }, (_, i) => `M${x + 17 + i * 22} ${top + 16}V434`);
  return (
    <>
      <rect x={x} y={top} width={width} height={440 - top} fill="var(--line-strong)" />
      <path d={columns.join("")} stroke="var(--sand)" strokeWidth="10" strokeDasharray="14 16" />
    </>
  );
}

const CornerHouse = () => (
  <>
    <rect x="-10" y="250" width="114" height="190" fill="var(--line-strong)" />
    <rect x="-14" y="240" width="122" height="14" rx="3" fill="var(--switch-off)" />
    {[12, 56].map((x) => (
      <g key={x}>
        <rect x={x} y="280" width="32" height="46" rx="3" fill="var(--ink)" />
        <Glass x={x + 4} y={284} width={24} height={38} />
      </g>
    ))}
    <Awning x={6} y={352} width={82} height={18} stripes={4} color="brand-soft" />
    <rect x="10" y="382" width="74" height="52" rx="4" fill="var(--ink)" />
    <Glass x={14} y={386} width={66} height={44} />
  </>
);

const GardenWall = () => (
  <>
    <rect x="1784" y="372" width="130" height="68" fill="var(--line-strong)" />
    <path d="M1800 360h0M1846 360h0M1892 360h0" stroke="var(--brand-soft)" strokeWidth="30" strokeLinecap="round" />
    <path d="M1822 360h0M1870 360h0" stroke="var(--brand-soft)" strokeWidth="38" strokeLinecap="round" />
    <rect x="1780" y="364" width="138" height="10" rx="3" fill="var(--switch-off)" />
  </>
);

const Road = () => (
  <>
    <rect y="440" width="1900" height="30" fill="var(--line-strong)" />
    <rect y="440" width="1900" height="3" fill="var(--line)" />
    <rect y="470" width="1900" height="6" fill="var(--line-strong)" />
    <rect y="476" width="1900" height="90" fill="var(--road)" />
    <rect y="476" width="1900" height="5" fill="var(--ink)" opacity=".25" />
    <path d="M20 549H1900" stroke="var(--white)" strokeWidth="4" strokeDasharray="52 40" opacity=".8" />
  </>
);

const Tree = ({ x }) => (
  <g transform={`translate(${x} 466) scale(.9)`}>
    <ellipse cx="16" cy="2" rx="46" ry="7" fill="var(--ink)" opacity=".1" />
    <rect x="-4" y="-78" width="8" height="78" fill="var(--night-edge)" />
    <circle cy="-104" r="42" fill="var(--brand-soft)" />
    <circle cx="-20" cy="-88" r="28" fill="var(--brand-soft)" />
    <circle cx="16" cy="-122" r="26" fill="var(--brand-soft)" />
    <circle cx="-14" cy="-122" r="20" fill="var(--tint-strong)" />
  </g>
);

const StreetLamp = ({ x }) => (
  <g transform={`translate(${x} 466)`}>
    <rect x="-3" y="-172" width="6" height="172" fill="var(--ink)" />
    <path d="M0-170Q0-188 24-188" fill="none" stroke="var(--ink)" strokeWidth="5" />
    <path d="M14-192H36L31-181H19z" fill="var(--ink)" />
    <circle cx="25" cy="-177" r="5" fill="var(--peach-light)" />
    <rect x="-7" y="-8" width="14" height="8" rx="2" fill="var(--ink)" />
  </g>
);

const CodeStand = ({ x }) => (
  <g transform={`translate(${x} 464)`}>
    <ellipse cx="8" rx="30" ry="4" fill="var(--ink)" opacity=".14" />
    <path d="M-18 0L-10-60M18 0L10-60" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
    <rect x="-23" y="-68" width="46" height="56" rx="6" fill="var(--white)" stroke="var(--ink)" strokeWidth="2" />
    <rect x="-23" y="-68" width="46" height="13" rx="6" fill="var(--brand)" />
    <QrCode x={-12.6} y={-50} size={25.2} />
  </g>
);

const Car = () => (
  <g className="street-car">
    <g transform="translate(20 532)">
      <ellipse cx="108" cy="9" rx="106" ry="7" fill="var(--ink)" opacity=".3" />
      <path
        d="M8-14Q8-40 34-42L58-44L82-68Q90-76 102-76H150Q162-76 170-68L194-44Q214-42 214-22V-14Q214-6 206-6H16Q8-6 8-14z"
        fill="var(--brand)"
      />
      <path d="M88-64Q94-70 102-70H122V-46H66zM128-70H148Q158-70 164-64L184-46H128z" fill="var(--peach-light)" />
      <path d="M16-30H208" stroke="var(--brand-light)" strokeWidth="3" />
      {[52, 170].map((x) => (
        <circle cx={x} cy="-6" r="12" fill="var(--switch-off)" stroke="var(--night-light)" strokeWidth="10" key={x} />
      ))}
      <rect x="204" y="-34" width="10" height="7" rx="3" fill="var(--lamp)" />
      <rect x="8" y="-34" width="7" height="8" rx="2" fill="var(--copper)" />
    </g>
  </g>
);

export default function Street() {
  return (
    <svg
      className="street"
      viewBox="0 0 1900 560"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label="A street with a café, a bakery, a restaurant, a burger place and a pizzeria, each with a code to scan outside"
    >
      <path d="M0 330Q160 262 320 300T660 286T1000 292T1300 270T1600 292T1900 280V440H0z" fill="var(--sand)" opacity=".55" />
      {FAR_HOUSES.map(([x, width, top]) => (
        <FarHouse x={x} width={width} top={top} key={x} />
      ))}
      <CornerHouse />
      <Cafe />
      <Bakery />
      <Restaurant />
      <Burgers />
      <Pizzeria />
      <GardenWall />
      <Road />
      {[470, 810, 1170, 1492].map((x) => (
        <Tree x={x} key={x} />
      ))}
      <StreetLamp x={110} />
      <StreetLamp x={1452} />
      {[300, 612, 1106, 1300, 1652].map((x) => (
        <CodeStand x={x} key={x} />
      ))}
      <Car />
    </svg>
  );
}
