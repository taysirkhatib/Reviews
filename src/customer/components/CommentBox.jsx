import { forwardRef, useId } from "react";
import Icon from "../../ui/Icon";
import { COMMENT_MAX } from "../../core/format";
import CharLimit from "./CharLimit";
import { WORDS } from "../../config/language";
import { boxLabel } from "../../core/fields";

// COMMENT BOX: written feedback ("Tell us more"; required when Settings > Questions says so), up to COMMENT_MAX characters (a note shows once that's reached).
// The ref is the text box: picking "Other" under "What was wrong?" moves the customer here (WhyBox.jsx),
// and `other` then asks them to write what went wrong.
const CommentBox = forwardRef(function CommentBox(
  {
    value,
    onChange,
    other = false,
    label: wording,
    required = false,
    words = WORDS.en,
  },
  ref,
) {
  const noteId = useId();
  const label = boxLabel(wording || words.more, required);
  return (
    <>
      <div className="field area">
        <Icon name="chat" />
        <textarea
          ref={ref}
          className="comment-box"
          maxLength={COMMENT_MAX}
          placeholder={other ? boxLabel(words.moreOther, required) : label}
          aria-label={label}
          aria-required={required}
          aria-describedby={value.length >= COMMENT_MAX ? noteId : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <CharLimit id={noteId} value={value} max={COMMENT_MAX} words={words} />
    </>
  );
});

export default CommentBox;
