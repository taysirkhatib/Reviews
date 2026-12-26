import { useRef } from "react";
import "./Hero.css";
import HeroArch from "./HeroArch.jsx";
import HeroCards from "./HeroCards.jsx";
import Icon from "../../ui/Icon.jsx";
import { prefersCalm } from "../../ui/motion.js";
import { CONTACT_LINK } from "../../config/site.js";

const FACTS = [
  ["phone", "No app to install"],
  ["language", "English and Arabic"],
  ["layers", "Every branch, one screen"],
  ["send", "Alerts on Telegram"],
];

export default function Hero({ demo }) {
  const box = useRef(null);
  // the cards lean a little towards the pointer (Hero.css, .float)
  const lean = (x, y) => {
    box.current.style.setProperty("--lean-x", x.toFixed(3));
    box.current.style.setProperty("--lean-y", y.toFixed(3));
  };
  const onMouseMove = (event) => {
    if (prefersCalm()) return;
    const { left, top, width, height } = box.current.getBoundingClientRect();
    lean((event.clientX - left) / width - 0.5, (event.clientY - top) / height - 0.5);
  };

  return (
    <section className="hero" ref={box} onMouseMove={onMouseMove} onMouseLeave={() => lean(0, 0)}>
      <HeroArch />
      <div className="hero-text">
        <h1>
          Turn Every Customer Experience <span>Into Business Growth.</span>
        </h1>
        <p className="hero-lead">
          Give your customers a voice. Understand their experiences, uncover what needs improvement, and turn real-time
          feedback into smarter business decisions.
          <strong>Real&nbsp;feedback. Instant&nbsp;alerts. AI-powered&nbsp;insights.</strong>
        </p>
        <div className="hero-actions">
          <button type="button" className="btn-main" onClick={demo.toggleDemo}>
            <Icon name={demo.playing ? "stop" : "play"} />
            {demo.playing ? "Stop demo" : "Watch demo"}
          </button>
          <a className="btn-line" href={CONTACT_LINK}>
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
      <HeroCards demo={demo} />
      <p className="hero-sample">
        <Icon name="info" size={15} />
        Sample names and numbers
      </p>
    </section>
  );
}
