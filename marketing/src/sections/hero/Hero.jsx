// TOP OF THE PAGE: the promise, beside a picture that tells it (Stage.jsx)
import "./Hero.css";
import Stage from "./Stage.jsx";
import { DEMO_LINK } from "../../config/site.js";
import Icon from "../../ui/Icon.jsx";

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-words">
        <h1>
          Unhappy guests leave. <span>Now you’ll know why.</span>
        </h1>
        <p>Real feedback. Instant alerts. AI-powered insights.</p>
        <a className="btn-main" href={DEMO_LINK}>
          Book a demo
          <Icon name="chevronRight" size={18} stroke={2.2} />
        </a>
      </div>
      <Stage />
    </section>
  );
}
