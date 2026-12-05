import { Fragment, useCallback, useState } from "react";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { formatDate } from "../../../../core/format";
import { useBranchLabel } from "../../lib/branchLabel";
import FollowUpDetails, { servicesLowestFirst } from "./FollowUpDetails";
import "./FollowUp.css";

// Customers who rated any question low. One compact row each (services lowest first, one-line comment);
// VIEW opens the full details with call / WhatsApp.
export default function FollowUpTab({ followUp, onToggle }) {
  const branchOf = useBranchLabel();
  const [openId, setOpenId] = useState(null);
  const closeDetails = useCallback(() => setOpenId(null), []);
  const open = followUp.find((review) => review.id === openId);

  return (
    <>
      <section className="panel full panel-gap">
        <h3>CUSTOMERS TO FOLLOW UP</h3>
        <p className="legend sub-note">Any question rated {LOW_RATING_MAX} stars or fewer</p>
        {followUp.length === 0 ? (
          <p className="msg">No customers to follow up in this period.</p>
        ) : (
          <div className="tbl">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  {branchOf && <th>Branch</th>}
                  <th>Services</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Comment</th>
                  <th>Contacted</th>
                  <th aria-label="Details" />
                </tr>
              </thead>
              <tbody>
                {followUp.map((review) => {
                  const services = servicesLowestFirst(review);
                  return (
                    <tr key={review.id} style={review.contacted ? { opacity: 0.5 } : undefined}>
                      <td>{formatDate(review.created_at)}</td>
                      {branchOf && <td className="br-cell">{branchOf(review.branch_id)}</td>}
                      <td>
                        {services.length
                          ? services.map(({ question, value }, i) => (
                              <Fragment key={question.key}>
                                {i > 0 && <span className="sep"> · </span>}
                                <span className={value <= LOW_RATING_MAX ? "svc low" : "svc"}>
                                  {question.short || question.label} {value}
                                </span>
                              </Fragment>
                            ))
                          : "–"}
                      </td>
                      <td>{review.contact_name || "–"}</td>
                      <td>{review.contact_phone || <span className="muted">No number</span>}</td>
                      <td className="fu-cmt" title={review.comment || undefined}>{review.comment || "–"}</td>
                      <td>
                        <label className="done">
                          <input
                            type="checkbox"
                            className="check"
                            checked={Boolean(review.contacted)}
                            onChange={(event) => onToggle(review, event.target.checked)}
                          />
                          Done
                        </label>
                      </td>
                      <td className="fu-view">
                        <button className="tbtn" onClick={() => setOpenId(review.id)}>VIEW</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {open && <FollowUpDetails review={open} onToggle={onToggle} onClose={closeDetails} />}
    </>
  );
}
