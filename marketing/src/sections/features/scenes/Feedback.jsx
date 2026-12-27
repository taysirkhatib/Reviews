// FEEDBACK COLLECTION: a rating on the guest's phone, and what the shop gets from it
import "./Feedback.css";
import { Lines } from "./parts.jsx";
import Icon from "../../../ui/Icon.jsx";
import Phone from "../../../ui/Phone.jsx";
import Stars, { Rating } from "../../../ui/Stars.jsx";

const ANSWERS = [
  ["Food", 5],
  ["Speed", 4],
  ["Staff", 5],
];

export default function Feedback() {
  return (
    <div className="scene scene-feedback">
      <Lines
        id="feedback-light"
        light={[320, 200, 230]}
        lines="M212 110C190 110 194 76 172 76M212 262C190 262 192 284 170 284M428 128C450 128 448 98 470 98M428 262C450 262 446 276 470 276"
      />
      <div className="scene-cut">
        <Phone className="feedback-phone">
          <i>
            <Icon name="food" size={21} />
          </i>
          <b>Your Restaurant</b>
          <em>Your opinion matters!</em>
          {ANSWERS.map(([question, count]) => (
            <p key={question}>
              {question}
              <Rating count={count} size={17} />
            </p>
          ))}
          <p>Tell us more</p>
          <span className="scene-button">Send</span>
        </Phone>
      </div>
      <div className="scene-card overall wide-only">
        <small>Overall</small>
        <strong>
          4.7
          <Stars count={1} size={26} />
        </strong>
        <small>Three quick taps</small>
      </div>
      <div className="scene-card in-words wide-only">
        <small>In their words</small>
        <b>“The grill was perfect tonight.”</b>
      </div>
      <div className="scene-card where wide-only">
        <small>Where and when</small>
        <b>Hamra, table 4</b>
        <small>Sunday, 21:10</small>
      </div>
      <div className="scene-card has-icon who">
        <i className="initials">MK</i>
        <div>
          <b>Maya</b>
          <small>A guest you can reach</small>
        </div>
      </div>
    </div>
  );
}
