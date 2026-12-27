// A PHONE, seen from the front. Where it stands and how big it is: the CSS of its picture, by className.
import "./Phone.css";

export default function Phone({ className, children }) {
  return (
    <div className={`phone ${className}`}>
      <div className="phone-screen">{children}</div>
    </div>
  );
}
