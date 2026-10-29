import StarRow from "../../../../shared/components/StarRow";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { QUESTIONS } from "../../../../config/questions";
import { formatDate, phoneDigits } from "../../../../shared/lib/format";
import Modal from "../../components/Modal";

// The review's rated questions, lowest rating first (ties keep the QUESTIONS order).
export const servicesLowestFirst = (review) =>
  QUESTIONS.filter((q) => review[q.key])
    .map((question) => ({ question, value: review[question.key] }))
    .sort((a, b) => a.value - b.value);

// FOLLOW-UP DETAILS popup: every rating (lowest first), the full comment, call / WhatsApp and the Done tick.
export default function FollowUpDetails({ review, onToggle, onClose }) {
  const phone = review.contact_phone;

  return (
    <Modal
      onClose={onClose}
      title={
        <>
          {review.contact_name || "Customer"} <span className="muted">· {formatDate(review.created_at)}</span>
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

      {review.comment && <p className="fu-comment">“{review.comment}”</p>}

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

      <label className="done">
        <input
          type="checkbox"
          className="check"
          checked={Boolean(review.contacted)}
          onChange={(event) => onToggle(review, event.target.checked)}
        />
        Mark as contacted
      </label>
    </Modal>
  );
}
