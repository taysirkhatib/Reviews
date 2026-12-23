import Icon from "../../ui/Icon";
import { WORDS } from "@shop/language";
import { boxLabel, phoneOnly } from "../../core/fields";
import { phonePrefix } from "../../core/format";

// CONTACT BOX: the name and the phone number, optional unless Settings > Questions makes them required
// (core/fields.js), reworded or deleted there too (showName / showPhone). It appears once the customer rates
// the last question (the last row of stars), or when SEND finds a required one empty. The phone box takes
// numbers only (phoneOnly: letters are dropped as typed) and starts with the shop's country code (phonePrefix(), "+961 ")
// when tapped, so the customer types only their number; left with just that, it is empty again. The line under it follows the rating: any question
// rated low (LOW_RATING_MAX in config/settings.js) asks if we may make it right; otherwise it offers discounts
// and offers by message.
export default function ContactBox({
  name,
  onNameChange,
  phone,
  onPhoneChange,
  low,
  nameText,
  phoneText,
  showName = true,
  showPhone = true,
  nameRequired = false,
  phoneRequired = false,
  words = WORDS.en,
}) {
  const nameLabel = boxLabel(
    nameText || "",
    nameRequired,
    words.optional,
  );
  const phoneLabel = boxLabel(
    phoneText || "",
    phoneRequired,
    words.optional,
  );
  return (
    <div className="contact-box">
      {showName && (
        <div className="field">
          <Icon name="user" />
          <input
            type="text"
            maxLength={40}
            placeholder={nameLabel}
            aria-label={nameLabel}
            aria-required={nameRequired}
            autoComplete="given-name"
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
          />
        </div>
      )}
      {showPhone && (
        <div className="field">
          <Icon name="phone" />
          <input
            type="tel"
            maxLength={30}
            inputMode="tel"
            placeholder={phoneLabel}
            aria-label={phoneLabel}
            aria-required={phoneRequired}
            autoComplete="tel"
            dir={phone ? "ltr" : undefined}
            value={phone}
            onFocus={() => !phone && onPhoneChange(phonePrefix())}
            onBlur={() => phone.trim() === phonePrefix().trim() && onPhoneChange("")}
            onChange={(event) => onPhoneChange(phoneOnly(event.target.value))}
          />
        </div>
      )}
      <p className="contact-note" key={low ? "low" : "good"}>
        {low ? words.contactNote : words.goodNote}
      </p>
    </div>
  );
}
