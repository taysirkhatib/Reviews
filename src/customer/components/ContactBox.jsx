import Icon from "../../ui/Icon";

// CONTACT BOX: shown only when any question is rated low (see LOW_RATING_MAX in config/settings.js).
// The phone number only; the line under it asks if we may make it right.
export default function ContactBox({ phone, onPhoneChange }) {
  return (
    <div className="contact-box">
      <div className="field">
        <Icon name="phone" />
        <input
          type="tel"
          maxLength={30}
          placeholder="Phone / WhatsApp (optional)"
          autoComplete="tel"
          value={phone}
          onChange={(event) => onPhoneChange(event.target.value)}
        />
      </div>
      <p className="contact-note">Sorry we missed the mark. Want us to make it right?</p>
    </div>
  );
}
