// WHATSAPP FOLLOW-UP: the ready message on the left, and the same one in the chat
import "./FollowUp.css";
import { Lines } from "./parts.jsx";
import Icon from "../../../ui/Icon.jsx";
import Phone from "../../../ui/Phone.jsx";
import { Rating } from "../../../ui/Stars.jsx";

export default function FollowUp() {
  return (
    <div className="scene scene-chat">
      <Lines id="chat-light" light={[440, 200, 220]} lines="M270 206C296 206 294 150 320 150" />
      <div className="scene-card chat-ready wide-only">
        <Rating count={2} size={22} />
        <b>Tarek had a bad visit.</b>
        <small>His message is ready:</small>
        <p>Hi Tarek, sorry about the wait on Friday.</p>
        <span className="scene-button">
          <Icon name="send" size={18} stroke={2} />
          Send on WhatsApp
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
            <small>
              10:24 <Icon name="check" size={12} stroke={3} />
            </small>
          </p>
          <p className="is-guest">Thank you! See you Friday.</p>
        </Phone>
      </div>
    </div>
  );
}
