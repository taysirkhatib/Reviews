// WHAT HAPPENS ON THE FIRST SCREEN: the same evening twice. Without Rately nobody hears why the guests left; with it, every
// reason reaches the phone. It plays once by itself; "Watch demo" plays it again, until all three are ticked off.
import { useEffect, useRef, useState } from "react";
import { prefersCalm, useStory } from "../../ui/motion.js";

// heard: how many of the three guests told why. done: which of the alerts are ticked off
const NOBODY_HEARS = { isOn: false, heard: 0, done: [false, false, false], playing: false };

export function useEvening() {
  const picture = useRef(null);
  const [state, setState] = useState(NOBODY_HEARS);
  const { later, whenSeen, stop } = useStory();
  const change = (part) => setState((now) => ({ ...now, ...part }));

  const play = (isDemo) => {
    stop();
    setState({ ...NOBODY_HEARS, playing: isDemo });
    later(3300, () => change({ isOn: true }));
    [3900, 4800, 5700].forEach((ms, i) => later(ms, () => change({ heard: i + 1 })));
    if (!isDemo) return;
    [7000, 7900, 8800].forEach((ms, last) => later(ms, () => change({ done: [0, 1, 2].map((i) => i <= last) })));
    later(10500, () => change({ playing: false }));
  };

  useEffect(() => {
    if (prefersCalm()) change({ isOn: true, heard: 3 });
    else whenSeen(picture.current, 0.4, () => play(false));
  }, []);

  // "Watch demo", and "Stop demo" while it plays
  const toggleDemo = () => {
    if (state.playing) {
      stop();
      change({ isOn: true, heard: 3, playing: false });
      return;
    }
    // on a phone the picture is below the button
    picture.current.scrollIntoView({ block: "nearest", behavior: prefersCalm() ? "auto" : "smooth" });
    if (prefersCalm()) change({ isOn: true, heard: 3, done: [true, true, true] });
    else play(true);
  };

  // the switch: 0 without Rately, 1 with it
  const turn = (picked) => {
    stop();
    if (picked === 0) setState(NOBODY_HEARS);
    else if (prefersCalm()) change({ isOn: true, heard: 3 });
    else {
      change({ isOn: true, playing: false });
      for (let i = state.heard; i < 3; i++) later(350 + i * 650, () => change({ heard: i + 1 }));
    }
  };

  const tick = (guest) => change({ done: state.done.map((isDone, i) => (i === guest ? !isDone : isDone)) });

  return { ...state, picture, toggleDemo, turn, tick };
}
