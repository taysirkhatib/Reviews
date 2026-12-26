// WHAT HAPPENS IN THE FOUR STEPS: the drink or the shop gets fixed, and its rating climbs from 3.8 to 4.6. The first time
// both come by themselves, one after the other, while the three rating pages take turns; then it rests.
import { useEffect, useRef, useState } from "react";
import { prefersCalm, useStory } from "../../ui/motion.js";

const CLIMB = 8; // tenths of a star

export function useFixing() {
  const list = useRef(null);
  // kind: 0 the drink, 1 the shop. climbed: -1 while it isn't fixed yet, then 0 to 8. front: the rating page in front
  const [state, setState] = useState({ kind: 0, climbed: CLIMB, front: 0 });
  const { later, whenSeen, stop } = useStory();
  const change = (part) => setState((now) => ({ ...now, ...part }));

  const fix = (kind) => {
    stop();
    if (prefersCalm()) {
      change({ kind });
      return;
    }
    change({ kind, climbed: -1 });
    for (let climbed = 0; climbed <= CLIMB; climbed++) later(1100 + climbed * 110, () => change({ climbed }));
  };

  useEffect(() => {
    if (prefersCalm()) return;
    change({ climbed: -1 });
    whenSeen(list.current, 0.4, () => {
      fix(0);
      later(2700, () => change({ front: 1 }));
      later(5400, () => change({ front: 2 }));
      later(8100, () => {
        change({ front: 0 });
        fix(1);
      });
    });
  }, []);

  const nextPage = () => {
    stop();
    change({ climbed: CLIMB, front: (state.front + 1) % 3 });
  };

  const { kind, climbed, front } = state;
  return { list, kind, front, isFixed: climbed >= 0, rating: (3.8 + Math.max(0, climbed) / 10).toFixed(1), fix, nextPage };
}
