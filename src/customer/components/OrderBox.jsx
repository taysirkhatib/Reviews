import { useId } from "react";
import Icon from "../../ui/Icon";
import { ORDER_MAX } from "../../core/questions";
import CharLimit from "./CharLimit";
import { WORDS } from "../../config/language";
import { boxLabel } from "../../core/fields";

// ORDER BOX: "What was your order?", always shown just before "Tell us more", up to ORDER_MAX characters (a
// note shows once that's reached). Saved in the order_details column. label / required: Settings > Questions.
export default function OrderBox({ value, onChange, label: wording, required = false, words = WORDS.en }) {
  const noteId = useId();
  const label = boxLabel(wording || words.order, required);
  return (
    <>
      <div className="field order">
        <Icon name="bag" />
        <input
          type="text"
          maxLength={ORDER_MAX}
          placeholder={label}
          aria-label={label}
          aria-required={required}
          aria-describedby={value.length >= ORDER_MAX ? noteId : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <CharLimit id={noteId} value={value} max={ORDER_MAX} words={words} />
    </>
  );
}
