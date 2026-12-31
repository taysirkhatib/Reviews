import StarRow from "../../../../ui/StarRow";
import { answersOf } from "../../../../core/fields";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { reviewTypeOf } from "../../../../core/orderTypes";
import { QUESTIONS, reasonsOf } from "../../../../core/questions";
import { formatDate, phoneDigits } from "../../../../core/format";
import Modal from "../../../shell/Modal";
import { useBranchLabel } from "../../lib/branchLabel";
import DoneToggle from "./DoneToggle";

// The review's rated questions, lowest rating first (ties keep the QUESTIONS order).
export const servicesLowestFirst = (review) =>
  QUESTIONS.filter((q) => review[q.key])
    .map((question) => ({ question, value: review[question.key] }))
    .sort((a, b) => a.value - b.value);

// What the customer picked under "What was wrong?", what they ordered (rating page, low ratings) and the order
// type (which QR code: in-house or takeaway / delivery; reviews without one count as in-house).
export function WhyFacts({ review }) {
  const reasons = reasonsOf(review);
  const type = reviewTypeOf(review.order_type);
  return (
    <dl className="fu-why">
      {reasons.map(({ question, reason }) => (
        <div key={question.key}>
          <dt>What was wrong{reasons.length > 1 ? ` · ${question.short || question.label}` : ""}</dt>
          <dd dir="auto">{reason}</dd>
        </div>
      ))}
      {review.order_details && (
        <div className="order">
          <dt>Their order</dt>
          <dd dir="auto">{review.order_details}</dd>
        </div>
      )}
      {answersOf(review).map(({ label, answer }, i) => (
        <div className="order" key={`a${i}`}>
          <dt>{label}</dt>
          <dd dir="auto">{answer}</dd>
        </div>
      ))}
      {review.table_name && (
        <div className="order">
          <dt>Where they sat</dt>
          <dd dir="auto">{review.table_name}</dd>
        </div>
      )}
      {type && (
        <div className="order">
          <dt>Order type</dt>
          <dd>{type.label}</dd>
        </div>
      )}
    </dl>
  );
}

// ONE REVIEW'S DETAILS popup (Follow-up, and a click on a row of Reviews): every rating (lowest first), the full comment,
// call / WhatsApp and the Done tick. Without onToggle (Reviews) there is no tick; a login that may not see phone numbers gets no phone line.
export default function FollowUpDetails({ review, onToggle, onClose }) {
  const phone = review.contact_phone;
  const branchOf = useBranchLabel();

  return (
    <Modal
      onClose={onClose}
      title={
        <>
          {review.contact_name || "Customer"}{" "}
          <span className="muted">
            · {formatDate(review.created_at)}
            {branchOf && ` · ${branchOf(review.branch_id)}`}
          </span>
        </>
      }
    >
      {servicesLowestFirst(review).map(({ question, value }) => (
        <div className={value <= LOW_RATING_MAX ? "fu-rating low" : "fu-rating"} key={question.key}>
          <span>{question.label}</span>
          <StarRow value={value} />
          <b>{value}</b>
        </div>
      ))}

      <WhyFacts review={review} />

      {review.comment && <p className="fu-comment">“{review.comment}”</p>}

      {"contact_phone" in review && (
        <div className="fu-phone">
          {phone ? (
            <>
              <span>{phone}</span>
              <span>
                <a className="tbtn lk" href={`tel:+${phoneDigits(phone)}`}>CALL</a>
                <a
                  className="tbtn lk"
                  href={`https://wa.me/${phoneDigits(phone)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WHATSAPP
                </a>
              </span>
            </>
          ) : (
            <span className="muted">No number left</span>
          )}
        </div>
      )}

      {onToggle && (
        <DoneToggle
          big
          checked={Boolean(review.contacted)}
          onChange={(checked) => onToggle(review, checked)}
          label="Mark as contacted"
          doneLabel="Contacted"
        />
      )}
    </Modal>
  );
}
