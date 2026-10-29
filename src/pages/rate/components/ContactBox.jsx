import Icon from "../../../shared/components/Icon";

// CONTACT BOX: shown only when any question is rated low (see LOW_RATING_MAX in config/settings.js).
export default function ContactBox({ name, phone, onNameChange, onPhoneChange }) {
  return (
    <div className="contact-box">
      <p className="contact-title">
        Sorry we missed the mark. Want us to make it right?
      </p>
      <div className="field">
        <Icon name="user" />
        <input
          type="text"
          maxLength={80}
          placeholder="Your name (optional)"
          autoComplete="name"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
        />
      </div>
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
      <p className="contact-note">We only use this to follow up on your feedback.</p>
    </div>
  );
}
