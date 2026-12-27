// MOTION: what plays by itself, and when it must not
import { useEffect, useState } from "react";

// Visitors who asked their computer or phone for less motion get a still page.
const prefersCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Goes from 0 to 1 once, fast then slow, when that part comes into view. It is 1 in the built HTML and for calm visitors, so
// the real numbers are always there.
export function useCountUp(ms, ref) {
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    if (prefersCalm()) return undefined;
    setProgress(0);
    let frame;
    let start;
    const step = (now) => {
      start ??= now;
      const part = Math.min(1, (now - start) / ms);
      setProgress(1 - (1 - part) ** 3);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    const watcher = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (!isIntersecting) return;
        watcher.disconnect();
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.3 },
    );
    watcher.observe(ref.current);
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return progress;
}

// Plays a story written in CSS again and again. The picture has an animation called `clock`, which lasts as long as the
// story; when it ends, everything in the picture that plays once starts over. isLooping: the story may end empty, because
// it will start again (without scripts it plays once and its last picture stays).
export function useLoop(ref, clock) {
  const [isLooping, setIsLooping] = useState(false);

  useEffect(() => {
    const picture = ref.current;
    if (prefersCalm() || !picture.getAnimations) return undefined;
    const restart = () => {
      for (const animation of picture.getAnimations({ subtree: true })) {
        if (animation.effect.getTiming().iterations === 1) animation.currentTime = 0;
      }
    };
    const onEnd = ({ animationName }) => animationName === clock && restart();
    picture.addEventListener("animationend", onEnd);
    setIsLooping(true);
    restart();
    return () => picture.removeEventListener("animationend", onEnd);
  }, []);

  return isLooping;
}
