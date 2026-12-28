import OrderPicture from "../../effects/OrderPicture";
import { PICKS } from "../../core/orderTypes";
import { langProps } from "../lib/language";
import "./HowBox.css";

// "HOW DID YOU GET YOUR ORDER?": what a guest of the takeaway / delivery QR code sees before the questions. One tap opens
// the rating page (super admin > Branches switches it off for a shop that doesn't deliver).
export default function HowBox({ lang, words, onPick }) {
  return (
    <div className="how" {...langProps(lang)}>
      <h2 className="how-ask stagger" style={{ "--i": 2 }}>{words.how}</h2>
      <div className="how-picks stagger" style={{ "--i": 3 }}>
        {PICKS.map(({ key }) => (
          <button key={key} type="button" className="how-pick" onClick={() => onPick(key)}>
            <OrderPicture of={key} />
            {words[key]}
          </button>
        ))}
      </div>
    </div>
  );
}

// What was picked, above the questions: a tap goes back to change it.
export const HowBack = ({ lang, words, picked, onBack }) => (
  <div className="how-back" {...langProps(lang)}>
    <button type="button" onClick={onBack} autoFocus aria-label={`${words[picked]}. ${words.howChange}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M15 6l-6 6 6 6" />
      </svg>
      {words[picked]}
    </button>
  </div>
);
