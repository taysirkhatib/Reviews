import { WORDS } from "../../config/language";

// CHARACTER LIMIT: a text box stops taking text at its limit (maxLength), and this note shows under it only
// once the customer reaches it, so they know why typing stopped.
export default function CharLimit({ id, value, max, words = WORDS.en }) {
  if (value.length < max) return null;
  return (
    <p className="char-limit" id={id} aria-live="polite">
      {words.charLimit(max)}
    </p>
  );
}
