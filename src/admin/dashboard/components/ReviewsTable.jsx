import StarRow from "../../../ui/StarRow";
import { QUESTIONS } from "../../../config/questions";
import { formatDate } from "../../../core/format";
import { useBranchLabel } from "../lib/branchLabel";

// The reviews table used by the Overview and Reviews tabs.
export default function ReviewsTable({ rows }) {
  const branchOf = useBranchLabel();
  return (
    <div className="tbl">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            {branchOf && <th>Branch</th>}
            <th>Overall</th>
            {QUESTIONS.map((q) => (
              <th key={q.key}>{q.label}</th>
            ))}
            <th>Comment</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((review) => (
            <tr key={review.id}>
              <td>{formatDate(review.created_at)}</td>
              {branchOf && <td className="br-cell">{branchOf(review.branch_id)}</td>}
              <td>
                <StarRow value={review.overall} />
              </td>
              {QUESTIONS.map((q) => (
                <td key={q.key}>
                  <StarRow value={review[q.key]} />
                </td>
              ))}
              <td className="cmt">{review.comment || "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
