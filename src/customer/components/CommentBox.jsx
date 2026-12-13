import { useId } from "react";
import Icon from "../../ui/Icon";
import { COMMENT_MAX } from "../../core/format";
import CharLimit from "./CharLimit";

// COMMENT BOX: optional written feedback, up to COMMENT_MAX characters (a note shows once that's reached).
export default function CommentBox({ value, onChange }) {
  const noteId = useId();
  return (
    <>
      <div className="field area">
        <Icon name="chat" />
        <textarea
          className="comment-box"
          maxLength={COMMENT_MAX}
          placeholder="Tell us more"
          aria-label="Tell us more"
          aria-describedby={value.length >= COMMENT_MAX ? noteId : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <CharLimit id={noteId} value={value} max={COMMENT_MAX} />
    </>
  );
}
