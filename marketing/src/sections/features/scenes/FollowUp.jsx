// WHATSAPP FOLLOW-UP: the ready message is picked on the left, and is already in the chat
import "./FollowUp.css";
import { Lines } from "./parts.jsx";
import Icon from "../../../ui/Icon.jsx";
import Phone from "../../../ui/Phone.jsx";

const MESSAGES = [
  ["heart", "Thank you", "After a good visit"],
  ["chat", "Sorry", "After a low rating"],
  ["users", "We miss you", "After 7 weeks away"],
];

const Sent = ({ at }) => (
  <small>
    {at} <Icon name="check" size={12} stroke={3} />
  </small>
);

export default function FollowUp() {
  return (
    <div className="scene scene-chat">
      <Lines id="chat-light" light={[440, 200, 220]} lines="M280 181C302 181 296 166 318 166" />
      <div className="scene-card chat-ready wide-only">
        <b>Ready messages</b>
        {MESSAGES.map(([icon, name, when]) => (
          <p className={name === "Sorry" ? "is-picked" : undefined} key={name}>
            <i>
              <Icon name={icon} size={19} stroke={2} />
            </i>
            <span>
              <b>{name}</b>
              <small>{when}</small>
            </span>
            {name === "Sorry" && <Icon name="check" size={19} stroke={3} />}
          </p>
        ))}
        <span className="scene-button">
          <Icon name="send" size={18} stroke={2} />
          Send to Tarek
        </span>
      </div>
      <div className="scene-cut">
        <Phone className="chat-phone">
          <div className="chat-top">
            <i className="initials">TA</i>
            <div>
              <b>Tarek Aoun</b>
              <small>WhatsApp</small>
            </div>
          </div>
          <p>
            Hi Tarek, sorry about the wait on Friday. We added one more in the evening.
            <Sent at="10:24" />
          </p>
          <p className="is-guest">Thank you! See you Friday.</p>
          <p>
            Your table is ready.
            <Sent at="10:26" />
          </p>
        </Phone>
      </div>
    </div>
  );
}
