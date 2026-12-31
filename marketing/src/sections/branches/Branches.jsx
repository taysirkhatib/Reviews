// YOUR SCREEN CAN: every branch on one laptop. The buttons above it choose which branch it shows.
import { useState } from "react";
import "./Branches.css";
import Laptop from "./Laptop.jsx";
import { BRANCHES } from "./numbers.js";
import { Cup, Plant } from "../../ui/drawing.jsx";

export default function Branches() {
  const [picked, setPicked] = useState(0);
  return (
    <section className="branches" id="branches">
      <h2>
        You can’t be in every branch. <span>Your screen&nbsp;can.</span>
      </h2>
      <p className="branches-text">Not just a QR code: every rating, every branch, every day. It opens in any browser, nothing to install.</p>
      <div className="branches-choice" role="group" aria-label="Which branch">
        {BRANCHES.map(({ name }, i) => (
          <button type="button" aria-pressed={i === picked} onClick={() => setPicked(i)} key={name}>
            {name}
          </button>
        ))}
      </div>
      <div className="branches-table">
        <svg className="branches-plant" width="150" height="240" viewBox="-70 -190 150 240" aria-hidden="true">
          <Plant x={0} y={0} />
        </svg>
        <Laptop picked={picked} onPick={setPicked} />
        <svg className="branches-cup" width="150" height="154" viewBox="0 0 116 119" aria-hidden="true">
          <Cup x={57} y={100} steam="brand-soft" />
        </svg>
      </div>
    </section>
  );
}
