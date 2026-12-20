import { useId } from "react";
import Icon from "../../ui/Icon";
import { ANSWER_MAX, boxLabel } from "../../core/fields";
import CharLimit from "./CharLimit";
import { WORDS } from "../../config/language";

// EXTRA BOX: one of the boxes an admin added in Settings > Questions (core/fields.js), a one-line answer under
// "Tell us more", up to ANSWER_MAX characters. Saved in the review's "answers" column under the box's key.
export default function ExtraBox({
  label,
  value,
  onChange,
  required = false,
  words = WORDS.en,
}) {
  const noteId = useId();
  const text = boxLabel(label, required);
  return (
    <>
      <div className="field order">
        <Icon name="edit" />
        <input
          type="text"
          maxLength={ANSWER_MAX}
          placeholder={text}
          aria-label={text}
          aria-required={required}
          aria-describedby={value.length >= ANSWER_MAX ? noteId : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <CharLimit id={noteId} value={value} max={ANSWER_MAX} words={words} />
    </>
  );
}
