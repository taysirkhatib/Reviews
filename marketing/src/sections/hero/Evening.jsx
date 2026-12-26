// THE CAFÉ ON A FRIDAY EVENING: three guests walk out unhappy, and the switch shows whether anybody hears why.
// What happens when: useEvening.js.
import Door from "./Door.jsx";
import { Shade } from "../../ui/drawing.jsx";
import Icon from "../../ui/Icon.jsx";
import { GuestInCoat, GuestWithCup, GuestWithRucksack } from "../../ui/people.jsx";
import { LockedPhone } from "../../ui/Phone.jsx";
import Stars from "../../ui/Stars.jsx";
import Switch from "../../ui/Switch.jsx";

// x, y, size: where they walk. left, top: their thought, over their head
const GUESTS = [
  { Guest: GuestInCoat, x: 378, y: 572, size: 1, reason: "Cold coffee", stars: 1, left: "43.64%", top: "53.44%" },
  { Guest: GuestWithRucksack, x: 468, y: 576, size: 1.03, reason: "Slow service", stars: 2, left: "53.86%", top: "44.06%" },
  { Guest: GuestWithCup, x: 556, y: 572, size: 0.98, reason: "Wrong order", stars: 2, left: "63.64%", top: "54.06%" },
];

export default function Evening({ evening: { picture, isOn, heard, done, turn, tick } }) {
  return (
    <div className={isOn ? "evening" : "evening is-without"} ref={picture}>
      <Switch label="The same evening" options={["Without Rately", "With Rately"]} picked={isOn ? 1 : 0} onPick={turn} />
      <p className="evening-score">
        <span>
          <b>3</b>guests left
          <br />
          unhappy
        </span>
        <span>
          <b>{heard}</b>told you
          <br />
          why
        </span>
      </p>
      <div className="evening-street">
        <svg viewBox="0 -20 880 640" aria-hidden="true">
          <Door />
          {GUESTS.map(({ Guest, x, y, size, reason }, i) => (
            <g className="evening-guest" style={{ animationDelay: `${i * -0.9}s` }} key={reason}>
              <g transform={`translate(${x} ${y}) scale(${size})`}>
                <Shade x={0} y={1} rx={44} ry={6} />
                <Guest />
              </g>
            </g>
          ))}
        </svg>
        {GUESTS.map(({ reason, left, top }, i) => (
          <p className={i < heard ? "thought" : "thought is-unheard"} style={{ left, top }} key={reason}>
            {i < heard ? reason : "?"}
          </p>
        ))}
      </div>
      <div className="evening-floor">
        <LockedPhone>
          <p className="evening-quiet">No messages</p>
        </LockedPhone>
        <div className="evening-alerts">
          {GUESTS.map(({ reason, stars }, i) => (
            <div className={i < heard ? "evening-alert" : "evening-alert is-waiting"} key={reason}>
              <span className="alert-bell">
                <Icon name="bell" size={18} stroke={1.9} />
              </span>
              <p>
                <b>Low rating, Hamra</b>
                <small>
                  <span role="img" aria-label={stars === 1 ? "1 out of 5 stars" : `${stars} out of 5 stars`}>
                    <Stars count={stars} size={14} />
                  </span>
                  {reason}
                </small>
              </p>
              <button type="button" aria-label="Mark as contacted" aria-pressed={done[i]} onClick={() => tick(i)}>
                <Icon name="check" size={17} stroke={2.8} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
