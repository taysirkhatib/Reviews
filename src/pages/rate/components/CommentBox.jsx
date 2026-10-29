import Icon from "../../../shared/components/Icon";

// COMMENT BOX: optional written feedback.
export default function CommentBox({ value, onChange }) {
  return (
    <div className="field area">
      <Icon name="chat" />
      <textarea
        className="comment-box"
        maxLength={1000}
        placeholder="Tell us more (optional)"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
