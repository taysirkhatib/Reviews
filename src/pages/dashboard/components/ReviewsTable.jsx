import StarRow from "../../../shared/components/StarRow";
import { QUESTIONS } from "../../../config/questions";
import { formatDate } from "../../../shared/lib/format";

// The reviews table used by the Overview and Reviews tabs.
export default function ReviewsTable({ rows }) {
  return (
    <div className="tbl">
      <table>
        <thead>
          <tr>
            <th>Date</th>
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
