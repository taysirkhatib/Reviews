import Icon from "../../../shared/components/Icon";
import { scrollToTop } from "../hooks/useScrollState";

// "↑ top": a small round button in the bottom corner, shown once the page is more than a screen down.
export default function BackToTop({ show }) {
  return (
    <button
      type="button"
      className={show ? "to-top show" : "to-top"}
      aria-label="Back to top"
      title="Back to top"
      tabIndex={show ? 0 : -1}
      onClick={scrollToTop}
    >
      <Icon name="arrowUp" size={18} />
    </button>
  );
}
