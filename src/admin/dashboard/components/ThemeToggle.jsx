import { flushSync } from "react-dom";
import Icon from "../../../ui/Icon";

// Switches the theme with the new colours spreading out in a circle from (x, y), where the browser can
// (View Transitions); elsewhere, or for people who ask for less motion, it just switches.
export function switchThemeFrom(x, y, toggle) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reduce) {
    toggle();
    return;
  }
  const transition = document.startViewTransition(() => flushSync(toggle));
  transition.ready
    .then(() => {
      const end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 550, easing: "cubic-bezier(.2,.8,.2,1)", pseudoElement: "::view-transition-new(root)" }
      );
    })
    .catch(() => {});
}

// The middle of an element, for switchThemeFrom.
export function centerOf(element) {
  const box = element.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
}

// LIGHT / DARK button: the sun turns into a moon (and back), and the new colours spread from the button.
export default function ThemeToggle({ theme, onToggle }) {
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className="tbtn theme-btn theme-toggle"
      onClick={(event) => switchThemeFrom(...centerOf(event.currentTarget), onToggle)}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
    >
      <span className="ti ti-sun">
        <Icon name="sun" size={17} />
      </span>
      <span className="ti ti-moon">
        <Icon name="moon" size={17} />
      </span>
    </button>
  );
}
