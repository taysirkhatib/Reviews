// WHAT THE PICTURES SHARE: the warm light behind them, and the dotted lines that run to their cards
import "./scenes.css";

// light: [x, y, how big]. lines: their paths
export function Lines({ id, light: [x, y, size], lines, children }) {
  return (
    <svg className="scene-lines wide-only" width="640" height="370" viewBox="0 0 640 370" fill="none" aria-hidden="true">
      <radialGradient id={id}>
        <stop stopColor="var(--lamp-low)" stopOpacity=".4" />
        <stop offset="1" stopColor="var(--lamp-low)" stopOpacity="0" />
      </radialGradient>
      <circle cx={x} cy={y} r={size} fill={`url(#${id})`} />
      {children}
      <path className="flows" d={lines} />
    </svg>
  );
}
