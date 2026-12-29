// THE LOGOS: Rately's (the R with its sparkle, and the name; its colour: the CSS `fill` around it), and Atera Dev's,
// the company behind it (an A typed as /_\)
export const Mark = ({ size }) => (
  <svg width={size} height={size} viewBox="12 5 90 90" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M26 10H56C75 10 88 23 88 40C88 57 75 70 56 70H46V82Q46 90 38 90H26Q18 90 18 82V18Q18 10 26 10ZM60 25Q63 37 75 40Q63 43 60 55Q57 43 45 40Q57 37 60 25Z"
    />
    <path d="M50 62H68C70 74 78 84 94 86Q96 90 92 90H72C64 90 56 80 50 62Z" />
  </svg>
);

export const AteraLogo = () => (
  <span className="atera">
    <svg viewBox="2 4 96 91" aria-hidden="true">
      <path d="M38 15L12 84M62 15L88 84" />
      <path className="bar" d="M41 84H59" />
    </svg>
    <span>
      Atera <b>Dev</b>
    </span>
  </span>
);

export default function Logo() {
  return (
    <span className="rately">
      <Mark size={36} />
      Rately
    </span>
  );
}
