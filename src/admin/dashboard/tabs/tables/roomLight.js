import { useState } from "react";
import { BRAND } from "../../../../core/brand";

// THE LIGHT OF THE ROOM, for the two designs with lamps. It follows the clock of the shop's computer by itself. One picked by
// hand (remembered on this device) stays until the clock's own light changes: tomorrow morning it is day again.
export const LIGHTS = [
  ["day", "sun", "DAY"],
  ["sunset", "sunset", "SUNSET"],
  ["night", "moon", "NIGHT"],
];
const KEY = `${BRAND.id}_tables_light`;
const byClock = (hour) => (hour >= 6 && hour < 17 ? "day" : hour >= 17 && hour < 19 ? "sunset" : "night");
const kept = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY));
    return LIGHTS.some(([key]) => key === saved?.light) ? saved : null;
  } catch {
    return null;
  }
};

export default function useRoomLight() {
  const [hand, setHand] = useState(kept);
  const own = byClock(new Date().getHours());
  const pick = (light) => {
    const next = { light, instead: own };
    setHand(next);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage blocked: until the page closes */
    }
  };
  return [hand?.instead === own ? hand.light : own, pick];
}
