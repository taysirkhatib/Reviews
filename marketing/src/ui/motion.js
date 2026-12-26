// MOTION: what plays by itself, and when it must not
import { useEffect, useRef, useState } from "react";

// Visitors who asked their computer or phone for less motion get a still page.
export const prefersCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const TENTHS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]; // how often whenSeen looks

// The small story of one part: things that happen later, numbers that glide, waiting until a picture is seen.
// stop() ends all of it: when visitors press something themselves, and when the part leaves the page.
export function useStory() {
  const running = useRef([]);
  const stop = () => {
    running.current.forEach((end) => end());
    running.current = [];
  };
  useEffect(() => stop, []);

  const later = (ms, run) => {
    const timer = setTimeout(run, ms);
    running.current.push(() => clearTimeout(timer));
  };

  // calls paint with 0 to 1, fast then slow
  const glide = (ms, paint) => {
    let frame;
    let start;
    const step = (now) => {
      start ??= now;
      const part = Math.min(1, (now - start) / ms);
      paint(1 - (1 - part) ** 3);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    running.current.push(() => cancelAnimationFrame(frame));
  };

  // runs once, as soon as this share of the picture (0 to 1) is on the screen. Of a picture taller than the screen (a
  // phone on its side), the same share of the screen is enough.
  const whenSeen = (picture, share, run) => {
    const watcher = new IntersectionObserver(
      (changes) => {
        const isSeen = ({ intersectionRect, boundingClientRect }) =>
          intersectionRect.height >= share * Math.min(boundingClientRect.height, window.innerHeight);
        if (!changes.some(isSeen)) return;
        watcher.disconnect();
        run();
      },
      { threshold: TENTHS },
    );
    watcher.observe(picture);
    running.current.push(() => watcher.disconnect());
  };

  return { later, glide, whenSeen, stop };
}

// Goes from 0 to 1 once, when that part comes into view. It is 1 in the built HTML and for calm visitors, so the real
// numbers are always there.
export function useCountUp(ms, ref) {
  const [progress, setProgress] = useState(1);
  const { glide, whenSeen } = useStory();

  useEffect(() => {
    if (prefersCalm()) return;
    setProgress(0);
    whenSeen(ref.current, 0.3, () => glide(ms, setProgress));
  }, []);

  return progress;
}
