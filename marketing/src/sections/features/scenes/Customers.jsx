// CUSTOMERS DATA: every guest's name and number on one page. Made-up people; 72 is not a Lebanese mobile code
import "./Customers.css";
import "./scenes.css";
import Icon from "../../../ui/Icon.jsx";
import { Rating } from "../../../ui/Stars.jsx";

// name, the end of the phone number, visits, stars
const GUESTS = [
  ["Maya Khoury", 14, 12, 5],
  ["Karim Nassar", 27, 9, 5],
  ["Tarek Aoun", 38, 8, 2],
  ["Lina Saab", 41, 7, 5],
  ["Rana Haddad", 56, 6, 4],
  ["Jad Fares", 63, 5, 4],
  ["Nour Khalil", 70, 4, 3],
];

export default function Customers() {
  return (
    <div className="scene scene-people">
      <div className="scene-cut">
        <div className="people">
          <div className="people-top">
            <b>Customers</b>
            <em>1,284</em>
            <span className="wide-only">
              <Icon name="search" size={16} stroke={2.2} />
              Name or phone
            </span>
          </div>
          <p className="people-names">
            <span>Customer</span>
            <span>Phone</span>
            <span className="wide-only">Visits</span>
            <span className="wide-only">Last rating</span>
          </p>
          {GUESTS.map(([name, phone, visits, count]) => (
            <p className={count === 2 ? "is-picked" : undefined} key={name}>
              <span>
                <i className="initials">{name.replace(/[^A-Z]/g, "")}</i>
                <b>{name}</b>
              </span>
              <span className="people-phone">
                <Icon name="call" size={15} stroke={2} />
                +961 72 555 0{phone}
              </span>
              <span className="wide-only">{visits}</span>
              <span className="wide-only">
                {count === 2 ? (
                  <span className="scene-button">
                    <Icon name="chat" size={15} stroke={2.1} />
                    Message
                  </span>
                ) : (
                  <Rating count={count} size={16} />
                )}
              </span>
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
