// The strip holds the same row twice and slides by exactly one row, so the loop has no seam.
import "./Logos.css";
import { LOGOS } from "./logos.js";

export default function Logos() {
  return (
    <section className="logos" id="shops">
      <p className="logos-title">Works with shops like yours</p>
      <div className="logos-window" aria-hidden="true">
        <div className="logos-track">
          {["first", "second"].map((row) => (
            <div className="logos-set" key={row}>
              {LOGOS.map(({ name, width, height, paths }) => (
                <svg key={name} className="logo" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
                  {paths.map(([className, d], i) => (
                    <path key={i} className={className || undefined} d={d} />
                  ))}
                </svg>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
