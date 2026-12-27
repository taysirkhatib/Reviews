// THE LAST SCREEN: one more invitation, over a street full of shops
import "./Closing.css";
import Street from "./Street.jsx";
import { DEMO_LINK } from "../../config/site.js";
import Icon from "../../ui/Icon.jsx";

export default function Closing() {
  return (
    <section className="closing" id="contact">
      <h2>
        Turn Every Customer Experience <span>Into Business Growth.</span>
      </h2>
      <p>Your shop could be the next one on this street.</p>
      <a className="btn-main" href={DEMO_LINK}>
        Book a demo
        <Icon name="chevronRight" size={19} stroke={2.2} />
      </a>
      <Street />
    </section>
  );
}
