// PRICING: two packages side by side, paid by the month or by the year
import { useState } from "react";
import "./Pricing.css";
import { PRICES } from "../../config/prices.js";
import { DEMO_LINK } from "../../config/site.js";
import Icon from "../../ui/Icon.jsx";
import Switch from "../../ui/Switch.jsx";

const EXTRA_BRANCH = 0.5; // each extra branch is at half price
const YEAR = 11; // months to pay for a year: "1 month free"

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
  },
  {
    name: "Pro",
    isRecommended: true,
    price: PRICES.pro,
    line: "Know what to fix, and bring guests back.",
    parts: [
      "Everything in Standard",
      "Table view management",
      "Weekly and monthly AI reports",
      "Your regulars, by name",
      "Ready WhatsApp messages",
      "Compare your branches",
      "Lists for Excel and PDF",
    ],
  },
];

// $25, $12.50, $1,350
const dollars = (amount) => `$${amount.toLocaleString("en-US", { minimumFractionDigits: amount % 1 ? 2 : 0 })}`;

function Package({ name, isRecommended, price, line, parts, isYearly }) {
  const total = price * (isYearly ? YEAR : 1);
  return (
    <article className={isRecommended ? "package is-recommended" : "package"}>
      <h3>
        {name}
        {isRecommended && <em>Recommended</em>}
      </h3>
      <p className="package-line">{line}</p>
      <div className="package-price">
        <p>
          <strong>{dollars(total)}</strong>
          {isYearly ? "a year" : "a month"}
          <small>Each extra branch: {dollars(total * EXTRA_BRANCH)}</small>
        </p>
        <a href={`${DEMO_LINK}-${name.toLowerCase()}`}>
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
  return (
    <section className="pricing" id="pricing">
      <h2>
        The price of a few coffees. <span>Guests who come back.</span>
      </h2>
      <p className="pricing-text">Pick the one that fits your shop. Ratings are unlimited in both.</p>
      <Switch
        label="How you pay"
        options={[
          "Monthly",
          <>
            Yearly <small>1 month free</small>
          </>,
        ]}
        picked={isYearly ? 1 : 0}
        onPick={(i) => setIsYearly(i === 1)}
      />
      <div className="packages">
        {PACKAGES.map((item) => (
          <Package {...item} isYearly={isYearly} key={item.name} />
        ))}
      </div>
    </section>
  );
}
