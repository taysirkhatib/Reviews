// RESULTS: what better ratings are worth, in four study numbers that count up once
import { useRef } from "react";
import "./Results.css";
import Icon from "../../ui/Icon.jsx";
import { PATHS } from "../../ui/icons.js";
import { useCountUp } from "../../ui/motion.js";

// Published studies of restaurants and hotels, not our own customers. Change a number only together with its source.
const RESULTS = [
  {
    from: 5,
    to: 9,
    text: "more sales with one more star",
    source: "Harvard, 2011",
    link: "https://www.library.hbs.edu/working-knowledge/the-yelp-factor-are-consumer-reviews-good-for-business",
    picture: (
      <>
        <path className="solid" d="M14 56h26v8H14zM16 46h26v8H16zM13 36h26v8H13z" />
        <path className="line" d="M46 62V30M39.5 36.5L46 30l6.5 6.5" />
        <path className="gold" transform="translate(16 7) scale(.92)" d={PATHS.star} />
      </>
    ),
  },
  {
    to: 49,
    text: "more often fully booked with half a star more",
    source: "Berkeley, 2012",
    link: "https://news.berkeley.edu/2012/09/04/yelp-reviews-boost-restaurant-business/",
    picture: (
      <>
        <path className="solid" d="M12 40h42v5H12zM30 45h6v19h-6zM23 62h20v4H23z" />
        <path className="line" d="M10 28v36M10 48h8v16M56 28v36M56 48h-8v16" />
        <path className="gold" d="M33 10v6M24 26a9 9 0 0 1 18 0z" />
      </>
    ),
  },
  {
    to: 11,
    text: "higher hotel prices, just as many guests",
    source: "Cornell, 2012",
    link: "https://ecommons.cornell.edu/items/d64bbbba-651a-4e13-a058-af3e2e82f4cf",
    picture: (
      <>
        <path
          className="solid"
          fillRule="evenodd"
          d="M33 17L55 39 37 62 13 40V21a4 4 0 0 1 4-4zM22 23a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z"
        />
        <path className="line" d="M50 24V8M43.5 14.5L50 8l6.5 6.5" />
      </>
    ),
  },
  {
    to: 12,
    text: "more reviews when the owner answers",
    source: "Boston University, 2017",
    link: "https://doi.org/10.1287/mksc.2017.1043",
    picture: (
      <>
        <path className="solid" d="M10 14h32a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H24l-9 8v-8h-5a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z" />
        <path className="gold" transform="translate(16 15) scale(.85)" d={PATHS.star} />
        <path className="line" d="M54 32h3a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-3v8l-9-8H34a4 4 0 0 1-4-4v-3" />
      </>
    ),
  },
];

// "+49%", or "+5–9%" for a range; one number while both ends are still the same
function percent({ from, to }, progress) {
  const low = Math.round((from ?? to) * progress);
  const high = Math.round(to * progress);
  return low === high ? `+${high}%` : `+${low}–${high}%`;
}

export default function Results() {
  const grid = useRef(null);
  const progress = useCountUp(2000, grid);
  return (
    <section className="results" id="results">
      <div className="results-inner">
        <p className="results-label">
          <Icon name="trend" size={17} stroke={2.2} />
          Real results
        </p>
        <h2>
          Happier guests. <span>Better business.</span>
        </h2>
        <p className="results-lead">Measured by researchers at Harvard, Berkeley, Cornell and Boston University.</p>
        <div className="results-grid" role="list" ref={grid}>
          {RESULTS.map((result) => (
            <div className="result" role="listitem" key={result.source}>
              <svg className="result-icon" width="66" height="74" viewBox="0 0 66 74" aria-hidden="true">
                {result.picture}
              </svg>
              <b>{percent(result, progress)}</b>
              <p>{result.text}</p>
              <small>
                <a href={result.link} target="_blank" rel="noopener">
                  {result.source}
                </a>
              </small>
            </div>
          ))}
        </div>
        <p className="results-note">Harvard and Berkeley studied restaurants. Cornell and Boston studied hotels. None of them are our customers.</p>
      </div>
    </section>
  );
}
