// RESULTS: four big numbers that count up once, each with a line under it that fills meanwhile (config/results.js)
import { useRef } from "react";
import "./Results.css";
import { RESULTS } from "../../config/results.js";
import Icon from "../../ui/Icon.jsx";
import { useCountUp } from "../../ui/motion.js";

export default function Results() {
  const grid = useRef(null);
  const progress = useCountUp(2000, grid);
  return (
    <section className="results" id="results">
      <p className="results-label">
        <Icon name="trend" size={17} stroke={2.2} />
        Real results
      </p>
      <h2>
        Happier guests. <span>Better business.</span>
      </h2>
      <div className="results-grid" role="list" ref={grid}>
        {RESULTS.map(({ title, sign, percent, line }) => (
          <div className="result" role="listitem" key={title}>
            <h3>{title}</h3>
            <b>
              <i>{sign}</i>
              {Math.round(percent * progress)}
              <i>%</i>
            </b>
            <div className="result-bar">
              <div style={{ scale: `${progress} 1` }} />
            </div>
            <p>{line}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
