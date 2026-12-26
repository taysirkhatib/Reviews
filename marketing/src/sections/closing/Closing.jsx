// THE LAST SCREEN: one more invitation, over a street full of shops
import "./Closing.css";
import Street from "./Street.jsx";
import { contactLink } from "../../config/site.js";
import DemoButton from "../../ui/DemoButton.jsx";
import Icon from "../../ui/Icon.jsx";

export default function Closing({ evening }) {
  return (
    <section className="closing" id="contact">
      <h2>
        Turn Every Customer Experience <span>Into Business Growth.</span>
      </h2>
      <p>Your shop could be the next one on this street.</p>
      <div className="actions">
        <a className="btn-main" href={contactLink()}>
          Contact us
          <Icon name="chevronRight" size={19} stroke={2.2} />
        </a>
        <DemoButton evening={evening} className="btn-line" />
      </div>
      <Street />
    </section>
  );
}
