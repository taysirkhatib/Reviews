import StarRow from "../../../ui/StarRow";
import { formatDate } from "../../../core/format";
import { useBranchLabel } from "../lib/branchLabel";

// Date / overall stars / comment table, used by the Comments tab and the Overview's "Latest comments".
export default function CommentsTable({ rows }) {
  const branchOf = useBranchLabel();
  return (
    <div className="tbl">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            {branchOf && <th>Branch</th>}
            <th>Overall</th>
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
              <td className="cmt">{review.comment}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
