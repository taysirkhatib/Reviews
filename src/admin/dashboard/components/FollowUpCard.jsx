import Icon from "../../../ui/Icon";
import { LOW_RATING_MAX } from "../../../config/settings";
import { QUESTIONS } from "../../../core/questions";
import { phoneDigits } from "../../../core/format";
import { shortAgo } from "../lib/stats";

const SHOWN = 4;

export const initialsOf = (name) => {
  const words = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase();
};

// TO FOLLOW UP (Overview): the newest customers not called yet, with CALL (or VIEW when no number was left)
// and a tick to mark them contacted. waiting: the newest few still to call; pending: how many are still to
// call; low: all low ratings of the period. onOpen: the Follow-up tab.
export default function FollowUpCard({ waiting, pending, low, onToggle, onOpen }) {
  const rows = waiting.slice(0, SHOWN);

  return (
    <section className="panel fu-card spot">
      <div className="panel-head">
        <div>
          <h3>To follow up</h3>
          <p className="panel-sub">Any service rated {LOW_RATING_MAX} ★ or less · newest first</p>
        </div>
        {low > 0 && (
          <button type="button" className="see-all" onClick={onOpen}>
            See all {pending} →
          </button>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="msg">{low ? "Everyone has been contacted. Nice work." : "No low ratings in this period."}</p>
      ) : (
        <div className="fu-card-rows">
          {rows.map((review) => {
            const lowest = Math.min(...QUESTIONS.map((q) => review[q.key] || 5));
            const phone = review.contact_phone;
            return (
              <div className="fu-card-row" key={review.id}>
                <span className="avatar" aria-hidden="true">{initialsOf(review.contact_name)}</span>
                <div className="fu-card-who">
                  <b>
                    {review.contact_name || "Customer"}
                    <span className="muted"> · {phone || "no number"}</span>
                  </b>
                  <span dir="auto">{review.comment || "No comment"}</span>
                </div>
                <span className="fu-card-when">
                  {lowest}★ · {shortAgo(review.created_at)}
                </span>
                <div className="fu-card-acts">
                  <button
                    type="button"
                    className="tick"
                    aria-label={`Mark ${review.contact_name || "this customer"} as contacted`}
                    title="Mark as contacted"
                    onClick={() => onToggle(review, true)}
                  >
                    <Icon name="check" size={14} />
                  </button>
                  {phone ? (
                    <a className="tbtn pill-btn" href={`tel:+${phoneDigits(phone)}`}>CALL</a>
                  ) : (
                    <button type="button" className="tbtn pill-btn" onClick={onOpen}>VIEW</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
