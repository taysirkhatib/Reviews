import StarRow from "../../../shared/components/StarRow";
import { formatDate } from "../../../shared/lib/format";

// Date / overall stars / comment table, used by the Comments tab and the Overview's "Latest comments".
export default function CommentsTable({ rows }) {
  return (
    <div className="tbl">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Overall</th>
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
              <td className="cmt">{review.comment}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
