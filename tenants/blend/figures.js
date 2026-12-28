// FIGURES: a small figure standing on each question's box on the rating page, by question key (questions.js), so it stays
// with its question when the order changes. They are the shop's own black and white couple; the pictures are in icons/.
//
//   src     the picture. The boxes make room for figures about 40 px high (src/customer/RatePage.css).
//   style   how wide it is and where it stands: px from the left or the right end of the box, and with marginBottom how far
//           it reaches below the box's top line (the edge of the shoes, or legs that hang over it)
//
// A shop without figures exports null.
import couple from "./icons/figure-couple.svg";
import running from "./icons/figure-running.svg";
import sitting from "./icons/figure-sitting.svg";

export const FIGURES = {
  speed: { src: running, style: { width: 42, right: 8, marginBottom: -1 } },
  staff: { src: couple, style: { width: 44, left: 8, marginBottom: -1 } },
  coffee: { src: sitting, style: { width: 27.5, right: 12, marginBottom: -15.4 } },
};

// (tenants/_template/figures.js explains it)
export const SCENE = null;
