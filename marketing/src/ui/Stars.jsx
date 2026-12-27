// STARS. They take their colour from the CSS `fill` around them.
import "./Stars.css";
import { PATHS } from "./icons.js";

export default function Stars({ count = 5, size }) {
  return Array.from({ length: count }, (_, i) => (
    <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS.star} />
    </svg>
  ));
}

// A rating: five stars, the first ones gold. --star-off: the colour of the others
export function Rating({ count, size }) {
  return (
    <span className="rating" role="img" aria-label={`${count} out of 5 stars`}>
      <Stars count={count} size={size} />
      {count < 5 && (
        <i>
          <Stars count={5 - count} size={size} />
        </i>
      )}
    </span>
  );
}
