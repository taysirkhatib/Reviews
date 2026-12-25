// A row of filled stars; they take their colour from the CSS `fill` around them.
import { PATHS } from "./icons.js";

export default function Stars({ count = 5, size }) {
  return Array.from({ length: count }, (_, i) => (
    <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS.star} />
    </svg>
  ));
}
