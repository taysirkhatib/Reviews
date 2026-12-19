import Icon from "../../ui/Icon";
import { WORDS } from "../../config/language";

// CONTACT BOX: the name and the phone number, both optional. It appears once the customer rates the last
// question (the last row of stars). The line under it follows the rating: any question rated low (LOW_RATING_MAX in
// config/settings.js) asks if we may make it right; otherwise it offers discounts and offers by message.
export default function ContactBox({ name, onNameChange, phone, onPhoneChange, low, words = WORDS.en }) {
  return (
    <div className="contact-box">
      <div className="field">
        <Icon name="user" />
        <input
          type="text"
          maxLength={40}
          placeholder={words.name}
          aria-label={words.name}
          autoComplete="given-name"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
        />
      </div>
      <div className="field">
        <Icon name="phone" />
        <input
          type="tel"
          maxLength={30}
          placeholder={words.phone}
          aria-label={words.phone}
          autoComplete="tel"
          value={phone}
          onChange={(event) => onPhoneChange(event.target.value)}
        />
      </div>
      <p className="contact-note" key={low ? "low" : "good"}>{low ? words.contactNote : words.goodNote}</p>
    </div>
  );
}
