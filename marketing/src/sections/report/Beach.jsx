// A DAY OFF: the owner in a beach chair under a parasol. The page they read lies on top of it, and their hands on top of the page
// (Report.jsx).
import { archPath, Paint, Shade } from "../../ui/drawing.jsx";

const WINDOW = `${archPath(386, 286, 294, 404)}z`;

const Paints = () => (
  <defs>
    <Paint id="paint-sunset" stops={[[0, "gold-tint"], [0.6, "lamp-pale"], [1, "lamp-deep"]]} />
    <Paint id="paint-sun" stops={[[0, "gold-light"], [1, "gold-soft"]]} />
    <Paint id="paint-sea" stops={[[0, "peach"], [1, "brand-soft"]]} />
    <Paint id="paint-beach" stops={[[0, "lamp-pale"], [1, "peach-light"]]} />
    <clipPath id="beach-window">
      <path d={WINDOW} />
    </clipPath>
  </defs>
);

const Boat = () => (
  <>
    <path d="M452 262H500L492 272H462z" fill="var(--wood-4)" />
    <path d="M474 226V258H452z" fill="var(--white)" />
    <path d="M479 232V258H496z" fill="var(--tint-strong)" />
    <path d="M476.5 222V264" stroke="var(--wood-2)" strokeWidth="1.8" />
  </>
);

const SkyAndSea = () => (
  <>
    <g fill="none" stroke="var(--brand-soft)" strokeWidth="1.3">
      <path d={archPath(386, 298, 294, 404)} opacity=".7" />
      <path d={archPath(386, 311, 294, 404)} opacity=".45" />
    </g>
    <path d={WINDOW} fill="url(#paint-sunset)" />
    <g clipPath="url(#beach-window)">
      <circle cx="232" cy="168" r="118" fill="var(--lamp-pale)" opacity=".7" />
      <circle cx="232" cy="168" r="74" fill="url(#paint-sun)" />
      <path d="M452 118c4-14 22-16 28-5 8-7 22-2 22 8h-58c0-2 4-4 8-3z" fill="var(--white)" opacity=".9" />
      <path
        d="M322 92q7-8 14 0q7-8 14 0M352 112q5-6 10 0q5-6 10 0"
        fill="none"
        stroke="var(--wood-5)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect x="90" y="258" width="600" height="90" fill="url(#paint-sea)" />
      <path
        d="M110 272h60M190 281h44M262 270h70M520 284h72M600 272h60M140 296h84M250 303h52M520 306h50M590 298h76M110 316h50M200 322h90M500 326h70M606 318h50"
        stroke="var(--gold-tint)"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity=".62"
      />
      <Boat />
      <path d="M90 342C200 326 300 338 386 332S600 328 690 342V404H90z" fill="var(--stone-dark)" />
      <path d="M90 342C200 326 300 338 386 332S600 328 690 342V350C600 336 480 342 386 341S200 336 90 351z" fill="var(--page)" />
    </g>
  </>
);

const Sand = () => (
  <>
    <path d="M14 470C40 432 160 398 386 398S732 432 746 470z" fill="url(#paint-beach)" />
    <path
      d="M96 452q26-9 52 0M604 456q24-8 48 0M176 436q16-5 32 0"
      fill="none"
      stroke="var(--brand-soft)"
      strokeWidth="2"
      strokeLinecap="round"
      opacity=".55"
    />
    <path
      d="M84 460h0M236 462h0M560 462h0M690 460h0M150 466h0M640 443h0"
      stroke="var(--wood-6)"
      strokeWidth="3.6"
      strokeLinecap="round"
    />
  </>
);

const Parasol = () => (
  <>
    <path d="M618 440L575 44" stroke="var(--wood-4)" strokeWidth="7" strokeLinecap="round" />
    <path d="M616 440L573 44" stroke="var(--brand-soft)" strokeWidth="2" strokeLinecap="round" />
    <g transform="translate(572 60) rotate(-8)">
      <path
        d="M0-82C-98-76-158-34-158 0Q-150 13-142 3Q-120 18-98 9Q-67 24-35 13Q0 26 35 13Q67 24 98 9Q120 18 142 3Q150 13 158 0C158-34 98-76 0-82z"
        fill="var(--page)"
      />
      <path
        d="M0-82C-98-76-158-34-158 0Q-150 13-142 3C-142-34-88-76 0-82zM0-82C-61-76-98-34-98 9Q-67 24-35 13C-35-34-22-76 0-82zM0-82C22-76 35-34 35 13Q67 24 98 9C98-34 61-76 0-82zM0-82C88-76 142-34 142 3Q150 13 158 0C158-34 98-76 0-82z"
        fill="var(--copper)"
      />
      <path d="M0-82C88-76 142-34 142 3Q150 13 158 0C158-34 98-76 0-82z" fill="var(--wood-2)" opacity=".2" />
      <circle cy="-85" r="5" fill="var(--wood-2)" />
    </g>
  </>
);

const Chair = () => (
  <>
    <Shade x={386} y={464} rx={200} ry={12} />
    <path d="M262 404L236 464M510 404L536 464" stroke="var(--wood-4)" strokeWidth="11" strokeLinecap="round" />
    <path d="M260 404L234 464M508 404L534 464" stroke="var(--brand-soft)" strokeWidth="3" strokeLinecap="round" />
    <rect x="282" y="74" width="209" height="90" fill="var(--page)" />
    {[282, 328.4, 374.8, 421.2, 467.6].map((x) => (
      <rect x={x} y="74" width="23.3" height="90" fill="var(--copper)" key={x} />
    ))}
    <rect x="282" y="74" width="209" height="12" fill="var(--ink)" opacity=".14" />
    <path d="M276 150V72M496 150V72" stroke="var(--brand-light)" strokeWidth="10" strokeLinecap="round" />
    <rect x="268" y="62" width="236" height="13" rx="6" fill="var(--brand-light)" />
    <rect x="268" y="62" width="236" height="4" rx="2" fill="var(--peach)" />
    <path d="M264 400H508V414Q386 436 264 414z" fill="var(--brand)" />
    <rect x="250" y="404" width="272" height="11" rx="5" fill="var(--brand-light)" />
    <rect x="250" y="404" width="272" height="3.5" rx="1.7" fill="var(--peach)" />
  </>
);

const HeadWithHat = () => (
  <>
    <path d="M360 118C360 98 412 98 412 118V150H360z" fill="var(--skin-light)" />
    <path
      d="M364 128C360 118 360 108 366 104H406C412 108 412 118 408 128 404 120 402 116 400 114H372C370 116 368 120 364 128z"
      fill="var(--wood-1)"
    />
    <path d="M306 122C326 106 446 106 466 122 446 134 326 134 306 122z" fill="var(--brass)" />
    <path d="M306 121C326 106 446 106 466 121 446 129 326 129 306 121z" fill="var(--brass-light)" />
    <path d="M346 117C344 84 356 76 386 76S428 84 426 117C410 123 362 123 346 117z" fill="var(--lamp)" />
    <path d="M404 78C420 82 427 92 426 117 420 119.5 412 121 404 121.5 410 104 410 90 404 78z" fill="var(--gold-soft)" />
    <path d="M345.5 104C360 111 412 111 426.5 104L426 117C410 123 362 123 346 117z" fill="var(--brand)" />
  </>
);

const Sandal = ({ x, toLeft }) => (
  <g transform={`translate(${x} 456) scale(${toLeft ? -1 : 1} 1)`}>
    <path d="M-11-6C-6-9 8-9 11-5L26 5C31 9 27 13 21 13H-7C-13 13-15 0-11-6z" fill="var(--skin-light)" />
    <path d="M-14 11H27C27 16 24 17 20 17H-9C-13 17-14 14-14 11z" fill="var(--brand)" />
    <path d="M0-7C8-1 14 3 17 11" fill="none" stroke="var(--brand)" strokeWidth="4" strokeLinecap="round" />
  </g>
);

// trousers rolled up over the ankles
const Legs = () => (
  <>
    <path d="M335 398H377L364 436H336zM397 398H439L438 436H410z" fill="var(--stone-dark)" />
    <path d="M364 398H377L364 436H355zM426 398H439L438 436H429z" fill="var(--stone-line)" />
    <path d="M341 438H359L358 454H342zM415 438H433L432 454H416z" fill="var(--skin-light)" />
    <rect x="335" y="431" width="30" height="8" rx="3" fill="var(--page)" />
    <rect x="409" y="431" width="30" height="8" rx="3" fill="var(--page)" />
    <Sandal x={348} toLeft />
    <Sandal x={426} />
  </>
);

const IcedCoffee = () => (
  <>
    <Shade x={126} y={456} rx={58} ry={8} />
    <path d="M126 352V452M126 420L98 454M126 420L154 454" stroke="var(--wood-4)" strokeWidth="6" strokeLinecap="round" />
    <rect x="70" y="340" width="112" height="12" rx="6" fill="var(--brand-light)" />
    <rect x="70" y="340" width="112" height="4" rx="2" fill="var(--peach)" />
    <path d="M104 278H148L142 340H110z" fill="var(--ground)" opacity=".72" />
    <path d="M105.5 294H146.5L142 340H110z" fill="var(--brand-light)" />
    <path d="M105.5 294H146.5L145 309C132 317 120 303 106.8 309z" fill="var(--stone-dark)" />
    <rect transform="rotate(12 117 302)" x="111" y="296" width="13" height="13" rx="3" fill="var(--white)" opacity=".62" />
    <rect transform="rotate(-14 134 306)" x="128" y="300" width="13" height="13" rx="3" fill="var(--white)" opacity=".5" />
    <path d="M134 330L143 256L154 250" fill="none" stroke="var(--brand)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M104 278H113L117 340H110z" fill="var(--white)" opacity=".5" />
    <path d="M104 278H148L142 340H110z" fill="none" stroke="var(--switch-off)" strokeWidth="1.2" strokeLinejoin="round" />
  </>
);

export default function Beach() {
  return (
    <svg viewBox="0 0 760 478" aria-hidden="true">
      <Paints />
      <SkyAndSea />
      <Sand />
      <Parasol />
      <Chair />
      <HeadWithHat />
      <Legs />
      <IcedCoffee />
    </svg>
  );
}

// how far each finger reaches over the page
const FINGERS = [34, 38, 36, 29];

const Hand = ({ x, toLeft }) => (
  <g transform={`translate(${x} 268) scale(${toLeft ? -1 : 1} 1)`}>
    <path d="M-26 58C-34 40-30 12-17 4L4 0V52L-8 72z" fill="var(--skin-light)" />
    <path d="M-34 92C-38 74-36 58-28 50L-6 66C-12 78-12 92-10 104z" fill="var(--white)" />
    {FINGERS.map((length, i) => (
      <g transform={`translate(-14 ${i * 12.7})`} key={length}>
        <rect width={length} height="12" rx="6" fill="var(--skin-tan)" />
        <rect width={length} height="10.5" rx="5.2" fill="var(--skin-light)" />
      </g>
    ))}
  </g>
);

export const Hands = () => (
  <svg viewBox="0 0 760 478" aria-hidden="true">
    <Hand x={176} />
    <Hand x={596} toLeft />
  </svg>
);
