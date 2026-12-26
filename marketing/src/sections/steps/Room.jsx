// STEPS 3 AND 4, THE SHOP: a guest at a table. First the lamp is broken and they read the menu with their phone's light; then
// there are three new lamps, and the owner is still on the ladder.
import UnderArch, { ARCH } from "./UnderArch.jsx";
import { Lamp } from "../../ui/drawing.jsx";
import { Jacket, LongHair, Shoe } from "../../ui/people.jsx";

const Wall = () => (
  <>
    <rect x="20" y="8" width="250" height="232" fill="url(#paint-wall)" />
    <rect x="20" y="176" width="250" height="62" fill="var(--brand-soft)" />
    <rect x="20" y="171" width="250" height="6" fill="var(--peach)" />
    <rect x="20" y="176" width="250" height="2" fill="var(--wood-6)" />
    <path d="M29 187h38v36h-38zM79 187h38v36h-38zM129 187h38v36h-38zM179 187h38v36h-38zM229 187h38v36h-38z" fill="none" stroke="var(--wood-6)" strokeWidth="1.3" />
    <rect x="20" y="231" width="250" height="8" fill="var(--wood-5)" />
  </>
);

// A framed landscape on the wall
const Painting = ({ x, y, width, height }) => (
  <svg x={x} y={y} width={width} height={height} viewBox="0 0 30 40" preserveAspectRatio="none">
    <rect width="30" height="40" rx="2" fill="var(--wood-4)" />
    <rect x="3" y="3" width="24" height="34" fill="var(--page)" />
    <path d="M3 37V25L11 17 17 26 23 21 27 28V37z" fill="var(--brand-soft)" />
    <circle cx="20" cy="12" r="3" fill="var(--lamp-low)" />
  </svg>
);

const BrokenLamp = () => (
  <>
    <path d="M186 0V46C186 54 190 56 191 62" fill="none" stroke="var(--wood-2)" strokeWidth="2" />
    <g transform="translate(192 62) rotate(24)">
      <path d="M-22 22a22 20 0 0 1 44 0z" fill="var(--brand)" />
      <path d="M-22 22a22 20 0 0 1 14-18.7C-13 10-14 16-14 22z" fill="var(--wood-6)" />
      <rect x="-22" y="20.5" width="44" height="3.4" rx="1.7" fill="var(--wood-2)" />
      <path d="M8 3L3 11 9 13 4 21" fill="none" stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M-5.5 25a5.5 5.5 0 0 0 11 0L3 28.5.500 25.5-2 29z" fill="var(--steel)" />
    </g>
    <path d="M172 98l-7 6M178 104l-3 8" fill="none" stroke="var(--steel-light)" strokeWidth="1.6" strokeLinecap="round" />
  </>
);

const Chair = () => (
  <>
    <path d="M107 236L111 205M137 236L134 205" fill="none" stroke="var(--wood-1)" strokeWidth="4" strokeLinecap="round" />
    <path d="M110 206C104 190 101 172 103 158" fill="none" stroke="var(--wood-1)" strokeWidth="4.4" strokeLinecap="round" />
    <rect x="105" y="202" width="35" height="6" rx="3" fill="var(--wood-2)" />
  </>
);

const Table = () => (
  <>
    <path d="M170 238C170 233 180 231 187 230V194H197V230C204 231 214 233 214 238z" fill="var(--night-light)" />
    <rect x="140" y="188" width="104" height="7" rx="3.5" fill="var(--brand-dark)" />
    <rect x="140" y="188" width="104" height="2.6" rx="1.3" fill="var(--brand-soft)" />
  </>
);

const Menu = () => (
  <g transform="translate(60 -131) rotate(12)">
    <path d="M-15-24H15V22H-15z" fill="var(--white)" stroke="var(--steel-light)" strokeWidth="1" />
    <rect x="-9" y="-17" width="18" height="3.4" fill="var(--brand)" />
    <rect x="-10" y="-9" width="20" height="2" fill="var(--wood-7)" />
    <rect x="-10" y="-3" width="20" height="2" fill="var(--wood-7)" />
    <rect x="-10" y="3" width="20" height="2" fill="var(--wood-7)" />
    <rect x="-10" y="9" width="20" height="2" fill="var(--wood-7)" />
    <rect x="-10" y="15" width="12" height="2" fill="var(--wood-7)" />
  </g>
);

// The guest with the cup from the first screen, sitting down
const Sitting = ({ children }) => <g transform="translate(130 252.5) scale(.56)">{children}</g>;

const Guest = () => (
  <Sitting>
    <path d="M-19-106C-25-92-24-80-15-76L30-75 32-40 43-40 47-82C47-92 42-96 34-97L20-108z" fill="var(--wood-3)" />
    <path d="M34-97C42-96 47-92 47-82L43-40H37L38-78C38-88 36-94 28-97z" fill="var(--night-light)" />
    <Shoe x={39} y={-29} angle={0} color="brand" />
    <Jacket />
    <LongHair />
    <Menu />
    <path
      d="M-1-147C-5-131-2-119 9-114L41-122"
      fill="none"
      stroke="var(--peach-light)"
      strokeWidth="13"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="46" cy="-123" r="5.6" fill="var(--skin-fair)" />
  </Sitting>
);

const Owner = () => (
  <g transform="translate(66 200)">
    <path d="M4-56H15C18-46 19-38 17-33L13-19H4L7-34C5-40 4-48 4-56z" fill="var(--wood-1)" />
    <rect x="1" y="-21" width="15" height="6" rx="3" fill="var(--ink)" />
    <path d="M-15-56H0C0-38-3-18-4-2H-13C-15-20-16-38-15-56z" fill="var(--night-light)" />
    <rect x="-16" y="-4" width="15" height="6" rx="3" fill="var(--ink)" />
    <path
      d="M-13-91C-21-86-25-78-23-70L-18-61"
      fill="none"
      stroke="var(--brand-light)"
      strokeWidth="8.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="-17" cy="-59" r="4.4" fill="var(--skin-tan)" />
    <path d="M-16-95C-18-80-17-64-15-53H15C17-64 18-80 16-95 11-100-11-100-16-95z" fill="var(--copper)" />
    <path d="M8-98C12-97 14-96 16-95 18-80 17-64 15-53H7C11-68 12-84 8-98z" fill="var(--brand-light)" />
    <path d="M-16-66H-9L-8-38H-16C-17-48-17-58-16-66zM16-66H9L8-38H16C17-48 17-58 16-66z" fill="var(--gold-tint)" />
    <path d="M-10-97L7-64M10-97L-7-64" fill="none" stroke="var(--gold-tint)" strokeWidth="3.4" />
    <rect x="-16.5" y="-67" width="33" height="4.6" fill="var(--gold-tint)" />
    <path d="M0-65C-6-70-11-68-10-64S-4-62 0-65 11-60 10-64 6-70 0-65zM-1-64L-5-52H-1L0-62 2-52H6L2-64z" fill="var(--tint-strong)" />
    <rect x="-4" y="-104" width="8" height="9" fill="var(--skin-tan)" />
    <circle cx="-9.5" cy="-107" r="2.3" fill="var(--skin-tan)" />
    <circle cx="9.5" cy="-107" r="2.3" fill="var(--skin-tan)" />
    <path d="M-10-107C-11-122 11-122 10-107 10-100 6-97 0-97S-10-100-10-107z" fill="var(--ink)" />
    <path d="M-7-114C-5-118 0-119 4-118" fill="none" stroke="var(--wood-3)" strokeWidth="2" strokeLinecap="round" />
    <path d="M14-91C23-94 27-100 26-108" fill="none" stroke="var(--copper)" strokeWidth="8.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M26-108L21-124" fill="none" stroke="var(--skin-tan)" strokeWidth="6.4" strokeLinecap="round" />
    <circle cx="20" cy="-127" r="4.6" fill="var(--skin-tan)" />
  </g>
);

const Ladder = () => (
  <g transform="translate(64 238)">
    <path d="M-20 0L-9-128M22-2L11-128" fill="none" stroke="var(--wood-6)" strokeWidth="3.4" strokeLinecap="round" opacity=".6" />
    <path
      d="M-25.2 -18H25.2M-23.2 -37H23.2M-21.3 -56H21.3M-19.4 -75H19.4M-17.5 -94H17.5M-15.6 -112H15.6"
      fill="none"
      stroke="var(--brand-soft)"
      strokeWidth="4.6"
    />
    <path d="M-27 0L-14-130M27 0L14-130" fill="none" stroke="var(--peach)" strokeWidth="5.6" strokeLinecap="round" />
    <path d="M-28.5 0L-15.5-130M25.5 0L12.5-130" fill="none" stroke="var(--tint-strong)" strokeWidth="1.4" strokeLinecap="round" />
    <rect x="-19" y="-134" width="38" height="6" rx="2" fill="var(--wood-6)" />
  </g>
);

const Toolbox = () => (
  <g transform="translate(28 238)">
    <path
      d="M9-17V-22a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5"
      fill="none"
      stroke="var(--wood-2)"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M4-15L-1-27" fill="none" stroke="var(--steel-dark)" strokeWidth="3" strokeLinecap="round" />
    <path d="M-5-32a5 5 0 0 1 6-1l-2 3.5 2.5 2.5 3.5-1a5 5 0 0 1-6 4.5 5 5 0 0 1-4-8.5z" fill="var(--steel-dark)" />
    <rect y="-17" width="34" height="17" rx="2.5" fill="var(--brand)" />
    <rect y="-17" width="34" height="5" rx="2.5" fill="var(--wood-2)" />
    <rect x="14" y="-14" width="6" height="5" rx="1" fill="var(--brass-light)" />
  </g>
);

const Flowers = () => (
  <g transform="translate(216 188) scale(.62)">
    <path d="M-7-16H7L5 0H-5z" fill="var(--copper)" />
    <path d="M0-16C-2-26-6-32-10-36M0-16C2-28 6-34 9-40M0-16V-44" fill="none" stroke="var(--wood-5)" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="-11" cy="-38" r="5" fill="var(--lamp-low)" />
    <circle cx="10" cy="-42" r="5" fill="var(--gold)" />
    <circle cy="-47" r="5.5" fill="var(--red-light)" />
  </g>
);

// What the phone's light reaches: the menu, a little of the guest, and the hand with the phone
const InTheLight = () => (
  <>
    <path d="M152 155L143 190H188L162 152z" fill="url(#paint-torch)" />
    <Sitting>
      <Menu />
      <circle cx="46" cy="-123" r="5.6" fill="var(--skin-fair)" />
      <g opacity=".5">
        <LongHair />
      </g>
    </Sitting>
    <circle cx="157" cy="154" r="17" fill="url(#paint-glow)" />
    <path d="M135 170C142 171 147 168 151 162" fill="none" stroke="var(--steel)" strokeWidth="6" strokeLinecap="round" />
    <circle cx="152.5" cy="159" r="3.2" fill="var(--skin-light)" />
    <rect
      transform="translate(156 151) rotate(-52)"
      x="-10"
      y="-3"
      width="20"
      height="6"
      rx="2"
      fill="var(--night-deep)"
      stroke="var(--wood-5)"
      strokeWidth=".8"
    />
    <circle cx="158" cy="154" r="2.4" fill="var(--gold-tint)" />
  </>
);

function Before() {
  return (
    <UnderArch id="room-before">
      <Wall />
      <Painting x={230} y={104} width={27} height={36} />
      <Painting x={44} y={104} width={40} height={30} />
      <BrokenLamp />
      <Chair />
      <Guest />
      <Table />
      <path d={ARCH} fill="var(--ink)" opacity=".8" />
      <InTheLight />
    </UnderArch>
  );
}

function After() {
  return (
    <UnderArch id="room-after">
      <Wall />
      <Painting x={230} y={104} width={27} height={36} />
      {[186, 135, 84].map((x) => (
        <circle className="step-light" cx={x} cy="104" r="66" fill="url(#paint-glow)" key={x} />
      ))}
      <Lamp x={135} y={82} size={1.05} />
      <Lamp x={186} y={82} size={1.05} />
      <Ladder />
      <Lamp x={84} y={82} size={1.05} />
      <Owner />
      <Chair />
      <Guest />
      <Table />
      <Flowers />
      <Toolbox />
      <path className="step-darkness" d={ARCH} fill="var(--ink)" />
    </UnderArch>
  );
}

export default function Room({ isFixed }) {
  return isFixed ? <After /> : <Before />;
}
