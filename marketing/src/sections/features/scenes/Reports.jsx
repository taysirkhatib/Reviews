// WEEKLY AND MONTHLY REPORTS: the report on an easel, with the sun coming up behind it
import { useState } from "react";
import { Cup, Drawing, Paint, Shade } from "./parts.jsx";
import "./Reports.css";
import Choices from "../Choices.jsx";
import Icon from "../../../ui/Icon.jsx";
import Stars from "../../../ui/Stars.jsx";

const REPORTS = [
  {
    name: "Weekly",
    title: "Your week",
    ready: "Ready Monday, 9:00",
    average: "4.5",
    love: "The iced latte",
    fix: "Slow on Friday evening",
    todo: "Add one, 18:00 to 21:00",
  },
  {
    name: "Monthly",
    title: "Your month",
    ready: "Ready on the 1st",
    average: "4.6",
    love: "Your friendly team",
    fix: "Coffee not hot enough",
    todo: "Check the machine on Fridays",
  },
];

// what a report always answers: [icon, title, the part of REPORTS]
const LINES = [
  ["heart", "Guests love", "love"],
  ["target", "To fix", "fix"],
  ["check", "Do this", "todo"],
];

// The pile next to the easel, from the top book down: [left, top, colour]
const BOOKS = [
  [495, 298, "var(--white)"],
  [489, 316, "var(--stone-dark)"],
  [497, 334, "var(--ground)"],
  [492, 352, "var(--tint-strong)"],
];

export default function Reports() {
  const [picked, setPicked] = useState(0);
  const report = REPORTS[picked];
  return (
    <div className="scene scene-reports">
      <div className="scene-art">
        <Drawing width={610}>
          <Paint id="paint-sunrise" stops={[[0, "lamp-pale"], [0.55, "lamp-deep"], [1, "lamp-low"]]} />
          <Paint id="paint-ledge" stops={[[0, "wood-6"], [1, "wood-4"]]} />
          <clipPath id="above-floor">
            <path d="M-60-120H700V370H-60z" />
          </clipPath>
          <g clipPath="url(#above-floor)">
            <g fill="none" stroke="var(--brand-soft)" strokeWidth="1.2">
              <circle cx="286" cy="206" r="252" opacity=".6" />
              <circle cx="286" cy="206" r="274" opacity=".36" />
              <circle className="wide-only" cx="286" cy="206" r="298" opacity=".2" />
            </g>
            <circle cx="286" cy="206" r="230" fill="url(#paint-sunrise)" />
          </g>
          <Shade x={286} rx={210} ry={12} />
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M286 200V366" stroke="var(--wood-2)" strokeWidth="9" />
            <path d="M94 370L286-14 478 370" stroke="var(--wood-4)" strokeWidth="13" />
            <path d="M91 370L283-14 475 370" stroke="var(--wood-6)" strokeWidth="4" />
          </g>
          <circle cx="286" cy="-14" r="9" fill="var(--wood-2)" />
          <circle cx="284" cy="-16" r="4" fill="var(--wood-7)" />
          <rect x="98" y="316" width="376" height="15" rx="3" fill="url(#paint-ledge)" />
          <rect x="98" y="316" width="376" height="4" rx="2" fill="var(--wood-7)" />
          <g className="wide-only">
            <Shade x={544} rx={70} ry={9} />
            {BOOKS.map(([x, y, color]) => (
              <g key={y}>
                <rect x={x} y={y} width="104" height="18" rx="4" fill={color} stroke="var(--wood-7)" strokeWidth="1.2" />
                <path d={`M${x + 8} ${y + 7}h70m-70 5h84`} stroke="var(--stone-line)" strokeWidth="1.5" />
              </g>
            ))}
            <Cup x={541} y={286} />
          </g>
        </Drawing>
      </div>
      <div className="screen report" aria-live="polite">
        <div className="report-head">
          <span>
            <b>{report.title}</b>
            <small>{report.ready}</small>
          </span>
          <strong className="score">
            {report.average}
            <Stars count={1} size={24} />
          </strong>
        </div>
        {LINES.map(([icon, title, part]) => (
          <p className={`report-line ${part}`} key={part}>
            <i>
              <Icon name={icon} size={18} stroke={2.1} />
            </i>
            <span>
              <small>{title}</small>
              <b>{report[part]}</b>
            </span>
          </p>
        ))}
      </div>
      <Choices label="Weekly or monthly" options={REPORTS.map(({ name }) => name)} picked={picked} onPick={setPicked} />
    </div>
  );
}
