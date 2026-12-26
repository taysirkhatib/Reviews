// HOW IT WORKS: four steps, from the scan to the thing that gets fixed. The switch: is it in the drink, or in the shop?
import "./Steps.css";
import Drink from "./Drink.jsx";
import RatingPages from "./RatingPages.jsx";
import Room from "./Room.jsx";
import Scan from "./Scan.jsx";
import { useFixing } from "./useFixing.js";
import { Paint } from "../../ui/drawing.jsx";
import Icon from "../../ui/Icon.jsx";
import Stars from "../../ui/Stars.jsx";
import Switch from "../../ui/Switch.jsx";

// one for each side of the switch
const FIXES = [
  { problem: "Coffee not hot enough", guests: 9, better: "Your coffee gets better" },
  { problem: "Too dark to read the menu", guests: 8, better: "Your shop gets better" },
];

// The drink and the shop on top of each other; the picked one shows
function Place({ kind, isFixed }) {
  return (
    <div className="step-picture step-places">
      {[Drink, Room].map((Picture, i) => (
        <svg className={i === kind ? "is-picked" : undefined} viewBox="0 0 290 252" key={i} aria-hidden="true">
          <Picture isFixed={isFixed} />
        </svg>
      ))}
    </div>
  );
}

// The dotted line to the next step
const ToNext = () => (
  <svg className="step-line" viewBox="0 0 250 30" preserveAspectRatio="none" aria-hidden="true">
    <path d="M4 15C60 33 90 27 125 15S196-3 246 15" />
  </svg>
);

export default function Steps() {
  const { list, kind, isFixed, rating, front, fix, nextPage } = useFixing();
  const { problem, guests, better } = FIXES[kind];
  return (
    <section className={isFixed ? "steps" : "steps is-broken"} id="how-it-works">
      <svg className="paints" width="0" height="0" aria-hidden="true">
        <Paint id="paint-wall" stops={[[0, "gold-tint"], [1, "lamp"]]} />
        <Paint id="paint-wall-dim" stops={[[0, "line-strong"], [1, "steel-light"]]} />
        <Paint id="paint-steel" across stops={[[0, "white"], [0.5, "steel-light"], [1, "steel-dark"]]} />
        <Paint id="paint-torch" stops={[[0, "lamp", 0.95], [1, "lamp", 0.12]]} />
      </svg>
      <h2>
        One scan. A few taps. <span>You know.</span>
      </h2>
      <Switch label="What gets fixed" options={["Fix the drink", "Fix the shop"]} picked={kind} onPick={fix} />
      <ol ref={list}>
        <li>
          <Scan />
          <ToNext />
          <b className="step-number">1</b>
          <h3>They scan</h3>
          <p>The code stands on the table or the counter. No app.</p>
        </li>
        <li>
          <RatingPages front={front} onNext={nextPage} />
          <ToNext />
          <b className="step-number">2</b>
          <h3>They rate on your page</h3>
          <p>Made for your shop: your logo, your colours, your questions.</p>
        </li>
        <li>
          <Place kind={kind} isFixed={false} />
          <ToNext />
          <b className="step-number">3</b>
          <h3>You see what to fix</h3>
          <p>The branch, the problem and how many guests said it.</p>
          <div className="step-card is-problem">
            <i>!</i>
            <span>
              <b>{problem}</b>
              <small>Jounieh, {guests} guests this month</small>
            </span>
          </div>
        </li>
        <li>
          <Place kind={kind} isFixed />
          <b className="step-number">4</b>
          <h3>{better}</h3>
          <p>Fix it once. The next guests never meet it.</p>
          <div className="step-card is-fixed">
            <i>
              <Icon name="check" size={20} stroke={3.4} />
            </i>
            <span>
              <b>Fixed</b>
              <small>
                3.8
                <Icon name="arrow" size={15} stroke={2.4} />
                <strong>{rating}</strong>
                <Stars count={1} size={16} />
              </small>
            </span>
          </div>
        </li>
      </ol>
      <p className="sample">Sample shops and numbers</p>
    </section>
  );
}
