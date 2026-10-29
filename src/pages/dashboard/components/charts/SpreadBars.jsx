import { percent } from "../../../../shared/lib/format";

// How many ratings each star level got (5 down to 1), as bars with count and percentage.
export default function SpreadBars({ values }) {
  return (
    <>
      {[5, 4, 3, 2, 1].map((star) => {
        const count = values.filter((value) => value === star).length;
        const share = percent(count, values.length);
        return (
          <div className="dr" key={star}>
            <span>{star} ★</span>
            <div className="track">
              <i style={{ width: `${share}%` }} />
            </div>
            <span>
              {count} · {share}%
            </span>
          </div>
        );
      })}
    </>
  );
}
