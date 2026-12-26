// YOUR SCREEN CAN: every branch on one laptop. The shop fronts above it choose which branch it shows.
import { useState } from "react";
import "./Branches.css";
import Laptop from "./Laptop.jsx";
import { isLow, WEEK } from "./numbers.js";
import { FRONTS, WindowLight } from "./ShopFronts.jsx";
import { Cup, Plant } from "../../ui/drawing.jsx";
import Stars from "../../ui/Stars.jsx";

export default function Branches() {
  const [picked, setPicked] = useState(0);
  return (
    <section className="branches" id="branches">
      <svg className="paints" width="0" height="0" aria-hidden="true">
        <WindowLight />
      </svg>
      <h2>
        You can’t be in every branch. <span>Your screen&nbsp;can.</span>
      </h2>
      <p className="branches-text">Not just a QR code: every rating, every branch, every day. It opens in any browser, nothing to install.</p>
      <div className="branches-choice" role="group" aria-label="Which branch">
        {WEEK.map(({ name, average }, i) => {
          const Front = FRONTS[i];
          return (
            <button type="button" aria-pressed={i === picked} onClick={() => setPicked(i)} key={name}>
              <svg viewBox="0 0 148 106" aria-hidden="true">
                <Front />
              </svg>
              <span>
                {name}
                <b className={isLow(average) ? "is-low" : undefined}>
                  {average}
                  <Stars count={1} size={15} />
                </b>
              </span>
            </button>
          );
        })}
      </div>
      <div className="branches-table">
        <svg className="branches-plant" width="150" height="240" viewBox="-70 -190 150 240" aria-hidden="true">
          <Plant x={0} y={0} />
        </svg>
        <Laptop picked={picked} />
        <svg className="branches-cup" width="150" height="154" viewBox="0 0 116 119" aria-hidden="true">
          <Cup x={57} y={100} steam="brand-soft" />
        </svg>
      </div>
      <p className="sample">Sample names and numbers</p>
    </section>
  );
}
