import Icon from "../../../../ui/Icon";
import Modal from "../../../shell/Modal";
import { getCustomerVisits } from "../../../../core/reviews";
import { QUESTIONS, reasonsOf } from "../../../../core/questions";
import { answersOf } from "../../../../core/fields";
import { reviewTypeOf } from "../../../../core/orderTypes";
import { averageScore, phoneDigits } from "../../../../core/format";
import { useQuery } from "../../lib/queryCache";
import { Bone } from "../../components/Skeleton";
import { DASHBOARD as DASHBOARD_ERRORS } from "../../../../errors";

const toneOf = (score) => (score >= 4 ? "happy" : score >= 3 ? "okay" : "unhappy");
const dayText = (iso) => new Date(iso).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const timeText = (iso) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

// A CUSTOMER'S VISITS (Customers tab, a click on a row): who they are (visits, average, first and last visit, usual
// order, call / WhatsApp), then every visit newest first: when, where, what they ordered, how they rated each
// question, what was wrong and what they wrote. Loaded only when opened, kept like the lists (lib/queryCache.js).
// customer: the row ({ key, name, phone, visits, first, last, average, usualOrder }); nameOf(id) → branch name, or
// null with one branch.
export default function CustomerHistory({ customer, branchId, nameOf, onClose }) {
  const visits = useQuery(`cuv|${branchId || ""}|${customer.key}`, (signal) => getCustomerVisits(customer.key, branchId, signal));
  const digits = phoneDigits(customer.phone);
  const average = Number(customer.average);

  return (
    <Modal
      wide
      onClose={onClose}
      title={
        <>
          {customer.name || "No name"} <bdi className="muted">· {customer.phone}</bdi>
        </>
      }
    >
      <div className="cuh">
        <div className="cuh-facts">
          <div>
            <span>Visits</span>
            <b>{customer.visits}</b>
          </div>
          <div>
            <span>Average</span>
            <b className={toneOf(average)}>
              {average.toFixed(1)} <small aria-hidden="true">★</small>
            </b>
          </div>
          <div>
            <span>First visit</span>
            <b>{dayText(customer.first)}</b>
          </div>
          <div>
            <span>Last visit</span>
            <b>{dayText(customer.last)}</b>
          </div>
        </div>

        {customer.usualOrder && (
          <p className="cuh-usual">
            <Icon name="cup" size={14} /> Usually orders <b dir="auto">{customer.usualOrder}</b>
          </p>
        )}

        <div className="cuh-contact">
          <a className="tbtn lk" href={`tel:+${digits}`}>
            <Icon name="phone" size={14} /> CALL
          </a>
          <a className="tbtn lk" href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer">
            <Icon name="chat" size={14} /> WHATSAPP
          </a>
        </div>

        <p className="cuh-label">Visit history</p>
        {visits.data ? (
          <>
            <ol className="cuh-list">
              {visits.data.map((review) => (
                <Visit key={review.id} review={review} nameOf={nameOf} />
              ))}
            </ol>
            {customer.visits > visits.data.length && (
              <p className="cuh-more muted">
                Showing the latest {visits.data.length} of {customer.visits} visits.
              </p>
            )}
          </>
        ) : visits.error ? (
          <p className="msg load-error">
            {DASHBOARD_ERRORS.updateFailed}{" "}
            <button className="lnk" onClick={visits.reload}>
              TRY AGAIN
            </button>
          </p>
        ) : (
          <ol className="cuh-list" aria-label="Loading the visits">
            {Array.from({ length: Math.min(customer.visits, 3) }, (_, i) => (
              <li key={i} className="cuh-visit">
                <span className="cuh-dot" aria-hidden="true" />
                <div className="cuh-card">
                  <Bone w={150} h={12} />
                  <Bone w="70%" h={10} style={{ marginTop: 10 }} />
                  <Bone w="45%" h={10} style={{ marginTop: 8 }} />
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Modal>
  );
}

// One visit on the timeline (a review).
function Visit({ review, nameOf }) {
  const score = averageScore([review]);
  const type = reviewTypeOf(review.order_type);
  const rated = QUESTIONS.filter((q) => review[q.key]);
  const reasons = reasonsOf(review);
  const answers = answersOf(review);

  return (
    <li className="cuh-visit">
      <span className={`cuh-dot ${toneOf(score)}`} aria-hidden="true" />
      <div className="cuh-card">
        <div className="cuh-head">
          <div>
            <b>{dayText(review.created_at)}</b>
            <span className="muted"> · {timeText(review.created_at)}</span>
          </div>
          <span className={`cuh-score ${toneOf(score)}`}>
            {score ? score.toFixed(1) : "–"} <small aria-hidden="true">★</small>
          </span>
        </div>

        <div className="cuh-tags">
          {type && <span className={`rv-type ${type.key}`}>{type.label}</span>}
          {review.table_name && <span className="rv-type">{review.table_name}</span>}
          {nameOf && review.branch_id && (
            <span className="cuh-tag">
              <Icon name="pin" size={11} /> {nameOf(review.branch_id)}
            </span>
          )}
          {review.contacted && (
            <span className="cuh-tag done">
              <Icon name="check" size={11} /> Contacted
            </span>
          )}
        </div>

        <p className={review.order_details ? "cuh-order" : "cuh-order none"}>
          <Icon name="bag" size={13} />
          {review.order_details ? <span dir="auto">{review.order_details}</span> : <span>No order written</span>}
        </p>

        {rated.length > 0 && (
          <div className="rv-chips">
            {rated.map((q) => (
              <span key={q.key} className={`rv-chip ${toneOf(review[q.key])}`}>
                {q.short || q.label} <b>{review[q.key]}</b>
              </span>
            ))}
          </div>
        )}

        {(reasons.length > 0 || answers.length > 0) && (
          <dl className="cuh-facts-list">
            {reasons.map(({ question, reason }) => (
              <div key={question.key} className="wrong">
                <dt>What was wrong{reasons.length > 1 ? ` · ${question.short || question.label}` : ""}</dt>
                <dd dir="auto">{reason}</dd>
              </div>
            ))}
            {answers.map(({ label, answer }, i) => (
              <div key={`a${i}`}>
                <dt>{label}</dt>
                <dd dir="auto">{answer}</dd>
              </div>
            ))}
          </dl>
        )}

        {review.comment && (
          <p className="cuh-comment" dir="auto">
            “{review.comment}”
          </p>
        )}
      </div>
    </li>
  );
}
