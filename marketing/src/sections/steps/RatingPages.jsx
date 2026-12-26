// STEP 2: the rating pages of three made-up shops, each with its own logo, colours and questions. A tap brings the next one
// to the front.
import { Star } from "../../ui/drawing.jsx";

const SANS = { fontWeight: 700, fontSize: 10.5 };
const ARABIC = { fontFamily: "Cairo, sans-serif", fontWeight: 700 };

// questions: [the question, its stars]. row: [its ground, its edge, how round]. button: [its ground, its letters]
const SHOPS = [
  {
    id: "pot",
    name: "Copper Pot",
    nameStyle: { fontFamily: "Playfair Display, Georgia, serif", fontWeight: 800, fontSize: 16 },
    line: "Your opinion matters!",
    lineStyle: SANS,
    questions: [["Coffee", 5], ["Speed", 4], ["Staff", 5]],
    send: "Send",
    ground: "page",
    ink: "wood-2",
    accent: "brand",
    row: ["white", "stone-dark", 9],
    stars: ["gold", "sand"],
    button: ["brand", "white"],
    top: (
      <>
        <path
          d="M7 9H143V58C132 58 132 66 120.7 66S109.3 58 98 58 86.7 66 75.3 66 64 58 52.7 58 41.3 66 30 66 18.5 58 7 58z"
          fill="var(--brand-light)"
        />
        <path d="M18.7 9H41.3V58C33 58 34 66 30 66S27 58 18.7 58z" fill="var(--brand)" />
        <path d="M64 9H86.6V58C78.3 58 79.3 66 75.3 66S72.3 58 64 58z" fill="var(--brand)" />
        <path d="M109.4 9H132V58C123.7 58 124.7 66 120.7 66S117.7 58 109.4 58z" fill="var(--brand)" />
        <circle cx="75" cy="52" r="21" fill="var(--page)" />
        <circle cx="75" cy="52" r="21" fill="none" stroke="var(--lamp-low)" strokeWidth="1.4" />
        <path
          transform="translate(75 52) scale(.62) translate(-28 -31)"
          d="M8 23H33C32.5 28 31 30.5 30 32.5C36 37 38.5 43 37.5 49Q37 53 33 53H9Q5 53 4.5 49C3.5 43 6 37 11.5 32.5C10.5 30 9.5 28 4 24.5L8 23ZM31.5 23.5L52.5 13.5L54.2 17L32.2 28.5Z"
          fill="var(--brand)"
        />
      </>
    ),
  },
  {
    id: "fire",
    name: "Fold & Fire",
    nameStyle: { fontFamily: "Nunito, sans-serif", fontWeight: 900, fontSize: 16.5 },
    line: "How was the burger?",
    lineStyle: SANS,
    questions: [["Food", 5], ["Speed", 5], ["Staff", 4]],
    send: "Send",
    ground: "red",
    ink: "white",
    accent: "gold-light",
    row: ["page", "page", 13],
    stars: ["gold", "stone-dark"],
    button: ["gold", "red-dark"],
    top: (
      <>
        <path d="M7 17h136" stroke="var(--page)" strokeWidth="16" strokeDasharray="8" />
        <path d="M75 26C88 34 99 40 99 56A24 24 0 0 1 51 56C51 40 62 34 75 26z" fill="var(--red-dark)" />
        <path
          transform="translate(75 54) scale(.78) translate(-93 -25.5)"
          d="M93.4 4C94.5 13.8 103.7 17.5 103.7 31.1C103.7 40.9 98.5 47.1 92.8 47.1C86.6 47.1 82 41.5 82 33.5C82 27.4 85.4 23.7 86.6 18.8C88.8 21.2 89.4 23.7 90 25.5C93.4 20 94.5 12.6 93.4 4ZM92.8 43.4C96.2 43.4 98 40.9 98 37.8C98 33.5 95.1 31.1 92.3 27.4C91.1 31.7 87.7 33.5 87.7 37.2C87.7 40.3 89.4 43.4 92.8 43.4Z"
          fill="var(--gold)"
          fillRule="evenodd"
        />
      </>
    ),
  },
  {
    id: "cedar",
    isArabic: true,
    name: "الأرزة الصغيرة",
    nameStyle: { ...ARABIC, fontSize: 16 },
    line: "رأيك يهمنا",
    lineStyle: { ...ARABIC, fontSize: 12 },
    questions: [["الطعم", 5], ["السرعة", 4], ["الخدمة", 5]],
    send: "إرسال",
    ground: "ink",
    ink: "tint",
    accent: "gold-soft",
    row: ["night-light", "wood-5", 6],
    stars: ["gold-soft", "night-edge"],
    button: ["gold-soft", "night"],
    top: (
      <>
        <path d="M15 240V72C15 44 38 28 75 28S135 44 135 72V240" fill="none" stroke="var(--wood-5)" strokeWidth="1.1" />
        <path d="M19 240V73C19 48 41 32 75 32S131 48 131 73V240" fill="none" stroke="var(--wood-5)" strokeWidth=".7" />
        <path
          transform="translate(75 55) scale(.62) translate(-25 -29)"
          d="M25 3L33 14C30 13 28.5 13 27.5 13.5L41 25C36.5 23.5 33 23.3 30 24L49 38.5C41 36 34 35.8 27 37V55H23V37C16 35.8 9 36 1 38.5L20 24C17 23.3 13.5 23.5 9 25L22.5 13.5C21.5 13 20 13 17 14Z"
          fill="var(--gold-soft)"
        />
      </>
    ),
  },
];

// One phone, 150 wide. On the Arabic page a row starts at its right side
function RatingPage({ shop }) {
  const { id, isArabic, name, nameStyle, line, lineStyle, questions, send, ground, ink, accent, row, stars, button, top } = shop;
  const [rowGround, rowEdge, round] = row;
  const place = (star) => (isArabic ? 71.6 - star * 12.4 : 67.5 + star * 12.4);
  const starRow = (count, color) => Array.from({ length: count }, (_, i) => <Star key={i} x={place(i)} y={6.5} size={12} color={color} />);
  return (
    <svg viewBox="0 0 150 250" aria-hidden="true">
      <path d="M0 250V30A30 30 0 0 1 30 0H120A30 30 0 0 1 150 30V250z" fill="var(--night-deep)" />
      <clipPath id={`page-${id}`}>
        <path d="M7 250V32A23 23 0 0 1 30 9H120A23 23 0 0 1 143 32V250z" />
      </clipPath>
      <g clipPath={`url(#page-${id})`}>
        <rect x="7" y="9" width="136" height="241" fill={`var(--${ground})`} />
        {top}
        <text x="75" y={isArabic ? 86 : 88} textAnchor="middle" letterSpacing="-.3" fill={`var(--${ink})`} style={nameStyle}>
          {name}
        </text>
        <text x="75" y="102" textAnchor="middle" fill={`var(--${accent})`} style={lineStyle}>
          {line}
        </text>
        {questions.map(([question, count], i) => (
          <g transform={`translate(0 ${109 + i * 30})`} key={question}>
            <rect x="15" width="120" height="25" rx={round} fill={`var(--${rowGround})`} stroke={`var(--${rowEdge})`} />
            <text
              x={isArabic ? 128 : 23}
              y="16.8"
              textAnchor={isArabic ? "end" : "start"}
              fill={`var(--${isArabic ? ink : "wood-1"})`}
              style={{ ...(isArabic && ARABIC), fontWeight: 700, fontSize: 12 }}
            >
              {question}
            </text>
            {starRow(5, stars[1])}
            <g className={isArabic ? "page-stars from-right" : "page-stars"}>{starRow(count, stars[0])}</g>
          </g>
        ))}
        <rect x="15" y="201" width="120" height="26" rx={round} fill={`var(--${button[0]})`} />
        <text
          x="75"
          y="218.4"
          textAnchor="middle"
          fill={`var(--${button[1]})`}
          style={{ ...(isArabic && ARABIC), fontWeight: 800, fontSize: 12.5 }}
        >
          {send}
        </text>
      </g>
      <rect x="54" y="15" width="42" height="11" rx="5.5" fill="var(--night-deep)" />
    </svg>
  );
}

export default function RatingPages({ front, onNext }) {
  return (
    <button type="button" className="step-picture rating-pages" aria-label="Show another shop’s page" onClick={onNext}>
      {SHOPS.map((shop, i) => (
        <span className={["is-front", "is-right", "is-left"][(i - front + 3) % 3]} key={shop.id}>
          <RatingPage shop={shop} />
        </span>
      ))}
    </button>
  );
}
