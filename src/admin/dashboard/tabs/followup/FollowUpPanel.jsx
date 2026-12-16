import Icon from "../../../../ui/Icon";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { phoneDigits } from "../../../../core/format";
import { initialsOf } from "../../components/FollowUpCard";
import { useBranchLabel } from "../../lib/branchLabel";
import { WhyFacts, servicesLowestFirst } from "./FollowUpDetails";

const whenOf = (iso) =>
  new Date(iso).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

// FOLLOW-UP SIDE PANEL (wide screens): the customer picked in the list. Ratings as bars (lowest first), the
// comment, CALL / WHATSAPP and Mark as contacted (with undo), all without leaving the list.
// Picking another customer keeps the panel in place: the words fade across (each part keyed by the review, a
// little after the one above) and the rating bars slide to their new lengths.
// onHide: hides the panel so the list takes the full width (SHOW DETAILS above the list brings it back).
export default function FollowUpPanel({ review, onToggle, onHide }) {
  const branchOf = useBranchLabel();
  const hide = (
    <button type="button" className="icon-btn fu-panel-hide" aria-label="Hide details" title="Hide details" onClick={onHide}>
      <Icon name="sidebarOpen" size={16} />
    </button>
  );
  if (!review) {
    return (
      <aside className="fu-panel empty">
        {hide}
        <p className="muted">Pick a customer to see their ratings and how to reach them.</p>
      </aside>
    );
  }
  const phone = review.contact_phone;
  const done = Boolean(review.contacted);

  return (
    <aside className="fu-panel" aria-label={`${review.contact_name || "Customer"}: details`}>
      {hide}
      <div className="fu-panel-who fu-swap" key={`who-${review.id}`}>
        <span className="avatar big" aria-hidden="true">{initialsOf(review.contact_name)}</span>
        <div>
          <b>{review.contact_name || "Customer"}</b>
          <span className="muted">
            {whenOf(review.created_at)}
            {branchOf && (
              <>
                {" · "}
                <b className="fu-branch">{branchOf(review.branch_id)}</b>
              </>
            )}
          </span>
        </div>
      </div>

      <div className="fu-bars">
        {servicesLowestFirst(review).map(({ question, value }) => (
          <div className={value <= LOW_RATING_MAX ? "fu-bar low" : "fu-bar"} key={question.key}>
            <span>{question.label}</span>
            <span className="fu-bar-track">
              <i className={`mood ${value >= 4 ? "happy" : value === 3 ? "okay" : "unhappy"}`} style={{ width: `${(value / 5) * 100}%` }} />
            </span>
            <b>{value}</b>
          </div>
        ))}
      </div>

      <div className="fu-swap fu-swap-2" key={`why-${review.id}`}>
        <WhyFacts review={review} />
      </div>

      <p className={review.comment ? "fu-quote fu-swap fu-swap-2" : "fu-quote none fu-swap fu-swap-2"} key={`quote-${review.id}`}>
        {review.comment ? (
          <>
            <b className="fu-quote-label">Comment:</b> <bdi>{review.comment}</bdi>
          </>
        ) : (
          "No comment left."
        )}
      </p>

      {phone ? (
        <div className="fu-reach fu-swap fu-swap-3" key={`reach-${review.id}`}>
          <span className="fu-phone-num">{phone}</span>
          <div className="fu-reach-btns">
            <a className="tbtn fu-call" href={`tel:+${phoneDigits(phone)}`}>
              <Icon name="phone" size={15} />
              CALL
            </a>
            <a className="tbtn fu-wa" href={`https://wa.me/${phoneDigits(phone)}`} target="_blank" rel="noopener noreferrer">
              <Icon name="chat" size={15} />
              WHATSAPP
            </a>
          </div>
        </div>
      ) : (
        <p className="muted fu-nophone fu-swap fu-swap-3" key={`reach-${review.id}`}>No number left. Read the comment and pass it to the branch.</p>
      )}

      <button type="button" className={done ? "tbtn fu-mark done" : "tbtn fu-mark"} aria-pressed={done} onClick={() => onToggle(review, !done)}>
        {done ? (
          <>
            <Icon name="check" size={15} />
            CONTACTED · UNDO
          </>
        ) : (
          "MARK AS CONTACTED"
        )}
      </button>
      <small className="fu-saved">Saved at once · you can undo it any time.</small>
    </aside>
  );
}
