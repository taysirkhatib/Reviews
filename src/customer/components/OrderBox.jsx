import { useId } from "react";
import Icon from "../../ui/Icon";
import { ORDER_MAX } from "../../core/questions";
import CharLimit from "./CharLimit";
import { WORDS } from "../../config/language";

// ORDER BOX: "What was your order?", always shown just before "Tell us more", optional, up to ORDER_MAX
// characters (a note shows once that's reached). Saved in the order_details column.
export default function OrderBox({ value, onChange, words = WORDS.en }) {
  const noteId = useId();
  return (
    <>
      <div className="field order">
        <Icon name="bag" />
        <input
          type="text"
          maxLength={ORDER_MAX}
          placeholder={words.order}
          aria-label={words.order}
          aria-describedby={value.length >= ORDER_MAX ? noteId : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <CharLimit id={noteId} value={value} max={ORDER_MAX} words={words} />
    </>
  );
}
