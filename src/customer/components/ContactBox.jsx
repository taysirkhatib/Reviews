import Icon from "../../ui/Icon";
import { WORDS } from "../../config/language";

// CONTACT BOX: shown only when any question is rated low (see LOW_RATING_MAX in config/settings.js).
// The phone number only; the line under it asks if we may make it right.
export default function ContactBox({ phone, onPhoneChange, words = WORDS.en }) {
  return (
    <div className="contact-box">
      <div className="field">
        <Icon name="phone" />
        <input
          type="tel"
          maxLength={30}
          placeholder={words.phone}
          autoComplete="tel"
          value={phone}
          onChange={(event) => onPhoneChange(event.target.value)}
        />
      </div>
      <p className="contact-note">{words.contactNote}</p>
    </div>
  );
}
