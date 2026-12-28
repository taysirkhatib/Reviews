import { useEffect, useRef } from "react";
import { useBranchLabel } from "../lib/branchLabel";
import { roundedScore, shortAgo } from "../lib/stats";

const SHOWN = 6;

// LATEST COMMENTS (Overview): the newest comments as cards; one that arrives while the page is open slides
// in at the top. comments: the newest few with a comment; total: how many the period has.
// live: the time filter runs up to now (so new reviews can arrive), which shows LIVE.
export default function LatestComments({ comments, total, live, onSeeAll }) {
  const branchOf = useBranchLabel();
  const seen = useRef(null); // ids already shown; null until the first render
  const rows = comments.slice(0, SHOWN);
  const fresh = new Set(seen.current ? rows.filter((r) => !seen.current.has(r.id)).map((r) => r.id) : []);
  if (fresh.size > 2) fresh.clear(); // a new time or branch, not new arrivals: no slide-in

  useEffect(() => {
    seen.current = new Set([...(seen.current || []), ...rows.map((r) => r.id)]);
  });

  return (
    <section className="panel latest spot">
      <div className="panel-head">
        <h3>Latest comments</h3>
        {live && (
          <span className="live-mark">
            <span className="pulse" aria-hidden="true" />
            LIVE
          </span>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="msg">No comments in this period yet.</p>
      ) : (
        <div className="latest-list" role="log" aria-live="polite" aria-label="Latest comments">
          {rows.map((review) => {
            const score = roundedScore(review);
            return (
              <article key={review.id} className={fresh.has(review.id) ? "latest-item fresh" : "latest-item"}>
                <div className="latest-top">
                  <span className="latest-stars" aria-label={`${score} out of 5`}>
                    {"★".repeat(score)}
                    <i>{"★".repeat(5 - score)}</i>
                  </span>
                  <time dateTime={review.created_at}>{shortAgo(review.created_at)}</time>
                </div>
                <p dir="auto">{review.comment}</p>
                {branchOf && <small>{branchOf(review.branch_id)}</small>}
              </article>
            );
          })}
        </div>
      )}
      {onSeeAll && total > 0 && (
        <button type="button" className="see-all" onClick={onSeeAll}>
          See all {total} {total === 1 ? "comment" : "comments"} →
        </button>
      )}
    </section>
  );
}
