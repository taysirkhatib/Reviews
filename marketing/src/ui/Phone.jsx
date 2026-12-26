// A PHONE, seen from the front. Where it stands and how wide it is: the picture's own CSS. screen: a class for what is on it.
import "./Phone.css";

export default function Phone({ screen, children }) {
  return (
    <div className="phone">
      <div className={`phone-screen ${screen}`}>{children}</div>
    </div>
  );
}

// The locked phone of the two evening pictures, with room for a line under the clock
export function LockedPhone({ children }) {
  return (
    <Phone screen="is-locked">
      <p className="phone-clock">
        <b>20:41</b>
        Friday
      </p>
      {children}
    </Phone>
  );
}
