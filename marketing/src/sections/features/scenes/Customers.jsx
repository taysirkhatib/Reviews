// CUSTOMERS DATA AND LOYALTY: one guest, and what the shop knows. Made-up people; 72 is not a Lebanese mobile code
import "./Customers.css";
import { Lines } from "./parts.jsx";
import Stars from "../../../ui/Stars.jsx";

export default function Customers() {
  return (
    <div className="scene scene-guest">
      <Lines id="guest-light" light={[320, 200, 230]} />
      <div className="scene-card guest-last" />
      <div className="scene-card guest-next">
        <b>Karim Nassar</b>
        <span>9 visits</span>
      </div>
      <div className="scene-card guest">
        <div>
          <i className="initials">MK</i>
          <span>
            <b>Maya Khoury</b>
            <small>+961 72 555 014</small>
          </span>
        </div>
        <ul>
          <li>
            <strong>12</strong>visits
          </li>
          <li>
            <strong className="guest-usual">Iced latte</strong>her usual
          </li>
          <li>
            <strong>
              5 <Stars count={1} size={26} />
            </strong>
            last rating
          </li>
        </ul>
      </div>
    </div>
  );
}
