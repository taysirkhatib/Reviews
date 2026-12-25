// THE FIRST SCREEN'S STORY: the short demo, and what the cards around the headline show for it.
import { useEffect, useRef, useState } from "react";
import { prefersCalm } from "../../ui/motion.js";

const RANA = { guest: "Rana Haddad", stars: 2 };
const KARIM = { guest: "Karim Nassar", stars: 2, called: false };
const MAYA = { guest: "Maya Khoury", stars: 5, called: false };

const START = {
  ratings: [], // the demo's guests so far: { guest, stars, called }
  ranaCalled: false, // Rana's alert is there before the demo
  commentShown: false,
  lit: "", // the card that stands out for a moment
  playing: false,
};

export function useGuestDemo() {
  const [state, setState] = useState(START);
  const timers = useRef([]);

  const change = (part) => setState((now) => ({ ...now, ...part }));
  const later = (ms, part) => timers.current.push(setTimeout(() => change(part), ms));
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  // One unhappy guest, one happy guest, and the Monday report
  const toggleDemo = () => {
    clear();
    if (state.playing) {
      change({ playing: false, lit: "", ratings: [] });
      return;
    }
    // on a phone the cards are below the button
    document.querySelector(".hero-cards").scrollIntoView({ block: "nearest", behavior: prefersCalm() ? "auto" : "smooth" });
    const called = { ...KARIM, called: true };
    change({ playing: true, ratings: [KARIM], commentShown: false, lit: "work" });
    later(2000, { lit: "alert" });
    later(4300, { ratings: [called], lit: "called" });
    later(6500, { ratings: [called, MAYA], lit: "count" });
    later(8500, { commentShown: true, lit: "public" });
    later(10800, { lit: "report" });
    later(13700, { playing: false, lit: "" });
  };

  const showReport = () => {
    clear();
    change({ lit: "report", playing: false });
    later(2600, { lit: "" });
  };

  const { ratings, ranaCalled } = state;
  const unhappy = ratings.filter((rating) => rating.stars < 3);
  const lastUnhappy = unhappy.at(-1);

  const toggleCalled = () => {
    if (state.playing) return;
    if (lastUnhappy) change({ ratings: ratings.map((one) => (one === lastUnhappy ? { ...one, called: !one.called } : one)) });
    else change({ ranaCalled: !ranaCalled });
  };

  return {
    playing: state.playing,
    lit: state.lit,
    newRatings: ratings.length,
    newUnhappy: unhappy.length,
    lowRatings: 4 + unhappy.length,
    calledBack: 3 + (ranaCalled ? 1 : 0) + unhappy.filter((one) => one.called).length,
    alert: { ...(lastUnhappy ?? { ...RANA, called: ranaCalled }), isNew: ratings.length > 0 && ratings.at(-1) === lastUnhappy },
    commentShown: state.commentShown,
    toggleDemo,
    showReport,
    toggleCalled,
    toggleComment: () => change({ commentShown: !state.commentShown }),
  };
}
