// LOW REVIEWS MANAGEMENT: the low rating as the shop's team gets it on Telegram
import "./LowRating.css";
import { Lines } from "./parts.jsx";
import Icon from "../../../ui/Icon.jsx";
import Phone from "../../../ui/Phone.jsx";
import Stars, { Rating } from "../../../ui/Stars.jsx";

const ANSWERS = [
  ["Food", 5],
  ["Staff", 4],
  ["Speed", 2],
];

export default function LowRating() {
  return (
    <div className="scene scene-low">
      <Lines id="low-light" light={[330, 200, 240]} lines="M150 116C190 116 186 150 206 150M474 214C500 214 536 214 540 244">
        <g className="low-rings" stroke="var(--copper)">
          <circle cx="330" cy="190" r="150" opacity=".5" />
          <circle cx="330" cy="190" r="190" opacity=".35" />
          <circle cx="330" cy="190" r="230" opacity=".2" />
        </g>
      </Lines>
      <div className="scene-card low-speed wide-only">
        <small>Speed</small>
        <strong>
          2.0
          <Stars count={1} size={24} />
        </strong>
        <small>Hamra, table 7</small>
      </div>
      <div className="scene-cut">
        <Phone className="low-phone">
          <div className="chat-top">
            <i className="initials">
              <Icon name="bell" size={19} />
            </i>
            <div>
              <b>Rately alerts</b>
              <small>Your team</small>
            </div>
          </div>
          <div className="low-message">
            <b>Low rating, Hamra</b>
            <small>Table 7, Friday 20:41</small>
            {ANSWERS.map(([question, count]) => (
              <p key={question}>
                {question}
                <Rating count={count} size={13} />
              </p>
            ))}
            <small>Waited 20 minutes</small>
            <div>
              <b>Rana Haddad</b>
              <small>+961 72 555 056</small>
            </div>
          </div>
          <div className="low-buttons">
            <span className="scene-button">Message Rana</span>
            <span className="scene-button">Mark as contacted</span>
          </div>
        </Phone>
      </div>
      <div className="scene-card has-icon low-done">
        <i className="initials">
          <Icon name="check" size={20} stroke={2.8} />
        </i>
        <div>
          <b>Contacted</b>
          <small>3 minutes later</small>
        </div>
      </div>
    </div>
  );
}
