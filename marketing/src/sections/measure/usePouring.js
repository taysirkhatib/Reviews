// THE GLASSES FILL UP: from last month (0) to this month (1). Once by themselves, then whenever the switch is pressed.
import { useEffect, useRef, useState } from "react";
import { prefersCalm, useStory } from "../../ui/motion.js";

export function usePouring() {
  const picture = useRef(null);
  const [month, setMonth] = useState(1); // the one that is picked
  const [level, setLevel] = useState(1); // how far the glasses are on their way from last month to this month
  const { later, glide, whenSeen, stop } = useStory();

  const pour = (to, from = level) => {
    stop();
    setMonth(to);
    if (prefersCalm()) setLevel(to);
    else glide(1100, (part) => setLevel(from * (1 - part) + to * part));
  };

  useEffect(() => {
    if (prefersCalm()) return;
    setMonth(0);
    setLevel(0);
    whenSeen(picture.current, 0.6, () => later(1300, () => pour(1, 0)));
  }, []);

  return { picture, month, level, pour };
}
