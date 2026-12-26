// "Watch demo" plays the evening on the first screen (hero/useEvening.js); while it plays, the same button stops it.
import Icon from "./Icon.jsx";

export default function DemoButton({ evening, className, iconSize = 20 }) {
  return (
    <button type="button" className={className} onClick={evening.toggleDemo}>
      <Icon name={evening.playing ? "stop" : "play"} size={iconSize} />
      {evening.playing ? "Stop demo" : "Watch demo"}
    </button>
  );
}
