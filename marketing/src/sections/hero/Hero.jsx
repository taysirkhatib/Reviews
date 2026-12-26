// THE FIRST SCREEN: the promise, and beside it the café on a Friday evening (Evening.jsx)
import "./Hero.css";
import Evening from "./Evening.jsx";
import DemoButton from "../../ui/DemoButton.jsx";
import Icon from "../../ui/Icon.jsx";
import { contactLink } from "../../config/site.js";

const FACTS = [
  ["phone", "No app to install"],
  ["language", "English and Arabic"],
  ["layers", "Every branch, one screen"],
  ["send", "Alerts on Telegram"],
];

export default function Hero({ evening }) {
  return (
    <section className="hero">
      <div className="hero-row">
        <div className="hero-text">
          <h1>
            Unhappy guests&nbsp;leave. <span>Now you’ll know&nbsp;why.</span>
          </h1>
          <p className="hero-lead">
            Give your customers a voice. Understand their experiences, uncover what needs improvement, and turn real-time
            feedback into smarter business decisions.
            <strong>Real&nbsp;feedback. Instant&nbsp;alerts. AI-powered&nbsp;insights.</strong>
          </p>
          <div className="actions">
            <DemoButton evening={evening} className="btn-main" />
            <a className="btn-line" href={contactLink()}>
              Contact us
              <Icon name="chevronRight" size={19} stroke={2.2} />
            </a>
          </div>
          <ul className="hero-facts">
            {FACTS.map(([icon, text]) => (
              <li key={text}>
                <Icon name={icon} size={18} />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <Evening evening={evening} />
      </div>
      <p className="hero-sample sample">
        <Icon name="info" size={15} />
        Sample evening
      </p>
    </section>
  );
}
