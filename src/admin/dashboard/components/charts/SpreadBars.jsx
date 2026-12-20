import { percent } from "../../../../core/format";

const MOOD = { 1: "unhappy", 2: "unhappy", 3: "okay", 4: "happy", 5: "happy" };

// RATING SPREAD: how many reviews got each rounded rating, 5 down to 1, coloured like Satisfaction
// (red for 1–2 ★, grey for 3 ★, gold for 4–5 ★). counts: [1★ … 5★] (a total's spread, lib/summary.js).
export default function SpreadBars({ counts }) {
  const total = counts.reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...counts);
  return (
    <div className="spread">
      {[5, 4, 3, 2, 1].map((star) => {
        const count = counts[star - 1] || 0;
        return (
          <div className="spread-row" key={star} title={`${star} ★: ${count} reviews, ${percent(count, total)}%`}>
            <span>{star}★</span>
            <div className="spread-track">
              <i className={`mood ${MOOD[star]}`} style={{ width: `${(count / max) * 100}%` }} />
            </div>
            <b>{count}</b>
          </div>
        );
      })}
    </div>
  );
}
