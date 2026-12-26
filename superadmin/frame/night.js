// NIGHT COLOURS: on for this browser once the moon was pressed (styles/base.css)
import { keepHere, keptHere } from "../lib/here";
import { store } from "../lib/store";

export const NIGHT = store(keptHere("rately-night") === "1");
const show = () => document.documentElement.classList.toggle("night", NIGHT.get());
show();
export function turnNight() {
  NIGHT.set(!NIGHT.get());
  keepHere("rately-night", NIGHT.get() ? "1" : "");
  show();
}
