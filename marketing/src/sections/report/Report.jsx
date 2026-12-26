// TAKE THE DAY OFF: the owner reads the shop's report on the beach like a newspaper. The switch: the weekly or the monthly one.
import { useState } from "react";
import "./Report.css";
import Beach, { Hands } from "./Beach.jsx";
import Split from "../../ui/Split.jsx";
import Switch from "../../ui/Switch.jsx";

// Sample reports. low: how many low ratings a day, or in a branch; the most is shown in red
const PAPERS = [
  {
    name: "The Weekly",
    about: "Hamra",
    when: "Monday, 9:00",
    headline: "Good week, bad Friday.",
    low: [["M", 0], ["T", 0], ["W", 0], ["T", 0], ["F", 3], ["S", 1], ["S", 0]],
    notes: { Loved: "The iced latte", "To fix": "The wait on Friday evening", "Do first": "One more barista on Fridays" },
  },
  {
    name: "The Monthly",
    about: "All branches",
    when: "On the 1st",
    headline: "Hamra up, Jounieh down.",
    low: [["Hamra", 9], ["Verdun", 6], ["Jounieh", 21]],
    notes: { Loved: "The staff in Hamra", "To fix": "The wait in Jounieh", "Do first": "A second barista in Jounieh" },
  },
];

function Paper({ name, about, when, headline, low, notes }) {
  const most = Math.max(...low.map(([, count]) => count));
  return (
    <div className="paper">
      <p className="paper-name">
        <small>{about}</small>
        <b>{name}</b>
        <small>{when}</small>
      </p>
      <div className="paper-news">
        <div>
          <small>Low ratings</small>
          <div className="paper-bars">
            {low.map(([label, count], i) => (
              <span className={count === most ? "is-most" : undefined} key={i}>
                <b>{count || ""}</b>
                <i style={{ height: Math.max(2, Math.round((count / most) * 38)) }} />
                {label}
              </span>
            ))}
          </div>
        </div>
        <h3>{headline}</h3>
      </div>
      <div className="paper-notes">
        {Object.entries(notes).map(([label, note]) => (
          <p key={label}>
            <small>{label}</small>
            {note}
          </p>
        ))}
      </div>
    </div>
  );
}

export default function Report() {
  const [picked, setPicked] = useState(0);
  return (
    <Split
      id="report"
      pictureFirst
      title={
        <>
          Take the day&nbsp;off. <span>One page tells you everything.</span>
        </>
      }
      text="Your AI report says what guests loved, what went wrong and what to do first. A low rating still reaches your phone right away."
      picture={
        <div className="day-off">
          <div>
            <Beach />
            <Paper {...PAPERS[picked]} />
            <Hands />
          </div>
        </div>
      }
      note="Sample report"
    >
      <Switch label="Which report" options={["Weekly", "Monthly"]} picked={picked} onPick={setPicked} />
    </Split>
  );
}
