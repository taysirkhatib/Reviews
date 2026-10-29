import StarRow from "../StarRow";
import { formatDate } from "../../lib/format";

// Date / overall stars / comment table, used here and in the Overview's "Latest comments".
export function CommentsTable({ rows }) {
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

// Only the reviews that have a written comment (the time filter at the top applies).
export default function CommentsTab({ comments, shown, onShowMore }) {
  return (
    <section className="panel full panel-gap">
      <h3>CUSTOMER COMMENTS</h3>
      {comments.length === 0 ? (
        <p className="msg">No comments in this period yet.</p>
      ) : (
        <>
          <p className="legend sub-note">
            Showing {Math.min(shown, comments.length)} of {comments.length} comments.
          </p>
          <CommentsTable rows={comments.slice(0, shown)} />
          {comments.length > shown && (
            <button className="tbtn more" onClick={onShowMore}>SHOW MORE</button>
          )}
        </>
      )}
    </section>
  );
}
