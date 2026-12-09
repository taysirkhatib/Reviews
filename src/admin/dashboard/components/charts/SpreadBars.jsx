import { percent } from "../../../../core/format";

const MOOD = { 1: "unhappy", 2: "unhappy", 3: "okay", 4: "happy", 5: "happy" };

// RATING SPREAD: how many reviews got each rounded rating, 5 down to 1, coloured like Satisfaction
// (red for 1–2 ★, grey for 3 ★, gold for 4–5 ★).
export default function SpreadBars({ values }) {
  const max = Math.max(1, ...[1, 2, 3, 4, 5].map((s) => values.filter((v) => v === s).length));
  return (
    <div className="spread">
      {[5, 4, 3, 2, 1].map((star) => {
        const count = values.filter((value) => value === star).length;
        return (
          <div className="spread-row" key={star} title={`${star} ★: ${count} reviews, ${percent(count, values.length)}%`}>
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
