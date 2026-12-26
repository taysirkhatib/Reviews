// PRICING: two packages side by side. Their price follows the number of branches, and whether the shop pays by month or by year.
import { useState } from "react";
import "./Pricing.css";
import { ARE_SAMPLES, PRICES } from "../../config/prices.js";
import { contactLink } from "../../config/site.js";
import { Cup } from "../../ui/drawing.jsx";
import Icon from "../../ui/Icon.jsx";
import Switch from "../../ui/Switch.jsx";

const EXTRA_BRANCH = 0.5; // "each extra one at half price"
const YEAR = 10; // months to pay for a year: "2 months free"
const MOST_BRANCHES = 30;

const Cake = () => (
  <g transform="translate(31 134)">
    <ellipse cx="42" cy="-3" rx="60" ry="8" fill="var(--line-strong)" />
    <ellipse cx="42" cy="-6" rx="60" ry="8" fill="var(--white)" />
    <path d="M4-10L84-14V-58L4-50z" fill="var(--brand)" />
    <path d="M4-20L84-24.5V-32L4-27zM4-35L84-40.5V-48L4-42z" fill="var(--gold-tint)" />
    <path d="M4-50L84-58 64-68 2-56z" fill="var(--copper)" />
    <path d="M4-50L84-58V-53C78-49 74-54 68-51S56-46 50-49 38-44 32-46 18-41 12-43 6-40 4-42z" fill="var(--wood-2)" />
    <circle cx="56" cy="-68" r="8" fill="var(--red)" />
    <circle cx="53.5" cy="-71" r="2.4" fill="var(--white)" opacity=".6" />
    <path d="M57-75q3-9 11-10" fill="none" stroke="var(--wood-2)" strokeWidth="2.2" strokeLinecap="round" />
  </g>
);

const PACKAGES = [
  {
    name: "Standard",
    price: PRICES.standard,
    line: "Hear every guest, in every branch.",
    parts: [
      "Your page, your design",
      "QR codes for every branch",
      "English and Arabic",
      "Low rating alerts on Telegram",
      "A login for each manager",
      "A reviews page to share",
    ],
    picture: (
      <svg width="150" height="112" viewBox="0 0 150 112" aria-hidden="true">
        <Cup x={57} y={96} size={0.743} steam="brand-soft" />
      </svg>
    ),
  },
  {
    name: "Pro",
    isRecommended: true,
    price: PRICES.pro,
    line: "Know what to fix, and bring guests back.",
    parts: [
      "Everything in Standard",
      "Weekly and monthly AI reports",
      "Your regulars, by name",
      "Ready WhatsApp messages",
      "Compare your branches",
      "Lists for Excel and PDF",
    ],
    picture: (
      <svg width="270" height="136" viewBox="0 0 270 136" aria-hidden="true">
        <Cake />
        <Cup x={191} y={114} size={0.952} steam="brand-soft" />
      </svg>
    ),
  },
];

// $6, $4.50, $1,350
const dollars = (amount) => `$${amount.toLocaleString("en-US", { minimumFractionDigits: amount % 1 ? 2 : 0 })}`;

function Package({ name, isRecommended, price, line, parts, picture, branches, isYearly }) {
  const first = price * (isYearly ? YEAR : 1);
  const extra = first * EXTRA_BRANCH;
  return (
    <article className={isRecommended ? "package is-recommended" : "package"}>
      {picture}
      <h3>
        {name}
        {isRecommended && <em>Recommended</em>}
      </h3>
      <p className="package-line">{line}</p>
      <div className="package-price">
        <p>
          <strong>{dollars(first + (branches - 1) * extra)}</strong>
          {isYearly ? "a year" : "a month"}
          <small>
            {dollars(first)} for the first branch, {dollars(extra)} for each extra
          </small>
        </p>
        <a href={contactLink(`Rately ${name}`)}>
          Choose {name}
          <Icon name="chevronRight" size={18} stroke={2.2} />
        </a>
      </div>
      <ul>
        {parts.map((part) => (
          <li key={part}>
            <Icon name="check" size={12} stroke={3} />
            {part}
          </li>
        ))}
      </ul>
    </article>
  );
}

export default function Pricing() {
  const [isYearly, setIsYearly] = useState(false);
  const [branches, setBranches] = useState(1);
  return (
    <section className="pricing" id="pricing">
      <h2>
        The price of a few coffees. <span>Guests who come back.</span>
      </h2>
      <p className="pricing-text">You pay by branch: the first one in full, each extra one at half price. Ratings are unlimited in both.</p>
      <div className="pricing-choices">
        <Switch
          label="How you pay"
          options={[
            "Monthly",
            <>
              Yearly <small>2 months free</small>
            </>,
          ]}
          picked={isYearly ? 1 : 0}
          onPick={(i) => setIsYearly(i === 1)}
        />
        <div className="branch-count" role="group" aria-label="How many branches">
          <span>Branches</span>
          <button
            type="button"
            aria-label="One branch less"
            aria-disabled={branches === 1}
            onClick={() => setBranches(Math.max(1, branches - 1))}
          >
            <Icon name="minus" stroke={2.4} />
          </button>
          <b aria-live="polite">{branches}</b>
          <button
            type="button"
            aria-label="One branch more"
            aria-disabled={branches === MOST_BRANCHES}
            onClick={() => setBranches(Math.min(MOST_BRANCHES, branches + 1))}
          >
            <Icon name="plus" stroke={2.4} />
          </button>
        </div>
      </div>
      <div className="packages">
        {PACKAGES.map((item) => (
          <Package {...item} branches={branches} isYearly={isYearly} key={item.name} />
        ))}
      </div>
      <p className="sample">{ARE_SAMPLES ? "Sample prices, in US dollars" : "Prices in US dollars"}</p>
    </section>
  );
}
