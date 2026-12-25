// The fine-line arch behind the headline: two lines, the stone joints between them and a row of beads.
const CENTER = 720;
const SPRING = 690; // where the curve starts
const STONES = 40;

const point = (radius, angle) => [(CENTER + radius * Math.cos(angle)).toFixed(1), (SPRING + radius * Math.sin(angle)).toFixed(1)];
const arch = (r) => `M${CENTER - r} 4000V${SPRING}A${r} ${r} 0 0 1 ${CENTER + r} ${SPRING}V4000`;
const angles = Array.from({ length: STONES + 1 }, (_, i) => Math.PI + (i * Math.PI) / STONES);
const joints = angles.map((angle) => `M${point(640, angle).join(" ")}L${point(664, angle).join(" ")}`).join("");

export default function HeroArch() {
  return (
    <svg className="hero-arch" width="1440" height="772" viewBox="0 0 1440 772" aria-hidden="true">
      <path className="fill" d={`${arch(628)}Z`} />
      <path d={arch(628)} />
      <path d={arch(640)} />
      <path d={arch(664)} />
      <path className="joints" d={joints} />
      <g>
        {angles.map((angle) => {
          const [x, y] = point(676, angle);
          return <circle key={angle} cx={x} cy={y} r="1.7" />;
        })}
      </g>
    </svg>
  );
}
