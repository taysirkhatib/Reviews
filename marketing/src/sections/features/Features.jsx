// WHY RATELY: the six specialties. Each one is its name in big letters beside a picture of it (scenes/), and a dotted line
// links it to the next one. The words are here.
import "./Features.css";
import AiReport from "./scenes/AiReport.jsx";
import Analytics from "./scenes/Analytics.jsx";
import Customers from "./scenes/Customers.jsx";
import Feedback from "./scenes/Feedback.jsx";
import FollowUp from "./scenes/FollowUp.jsx";
import LowRating from "./scenes/LowRating.jsx";
import Icon from "../../ui/Icon.jsx";

// id: the menu's links (header/Header.jsx). name: its two halves. facts: the two short ones with a tick
const SPECIALTIES = [
  {
    id: "feedback",
    icon: "qr",
    name: ["Feedback", "collection"],
    line: "One scan, a few stars. They’ll tell their phone.",
    facts: ["No app to install", "English and Arabic"],
    Scene: Feedback,
  },
  {
    id: "low-reviews",
    icon: "bell",
    name: ["Low reviews management", "with Telegram bot"],
    isLong: true,
    line: "An unhappy guest? Your team knows right away, and why.",
    facts: ["Only low ratings", "One tap marks it done"],
    Scene: LowRating,
  },
  {
    id: "ai-reports",
    icon: "spark",
    name: ["Weekly", "AI reports"],
    line: "Every Monday at 9:00: what to fix first.",
    facts: ["Weekly for every branch", "Monthly for the whole shop"],
    Scene: AiReport,
  },
  {
    id: "follow-up",
    icon: "chat",
    name: ["WhatsApp", "follow-up"],
    line: "The message is ready. You press send.",
    facts: ["Ready messages", "From your own number"],
    Scene: FollowUp,
  },
  {
    id: "customers",
    icon: "users",
    name: ["Customers data", "and loyalty"],
    line: "Every guest’s name and number, on one page.",
    facts: ["Every visit", "Their usual order"],
    Scene: Customers,
  },
  {
    id: "analytics",
    icon: "chart",
    name: ["Advanced", "analytics"],
    line: "Catch a bad Friday before a bad month.",
    facts: ["Every branch", "Every day"],
    Scene: Analytics,
  },
];

// From the icon of the specialty before to this one's; the even ones have their picture on the right
function DottedLine({ toRight }) {
  return (
    <svg className="specialty-line" viewBox="0 0 120 370" preserveAspectRatio="none" aria-hidden="true">
      <path d={toRight ? "M36 0C98 0 22 370 84 370" : "M84 0C22 0 98 370 36 370"} />
    </svg>
  );
}

export default function Features() {
  return (
    <section className="features" id="features">
      <h2>
        Why Rately? <span>Six specialties.</span>
      </h2>
      <ul className="specialties">
        {SPECIALTIES.map(({ id, icon, name: [first, second], isLong, line, facts, Scene }, i) => (
          <li className="specialty" id={id} key={id}>
            {i > 0 && <DottedLine toRight={i % 2 === 1} />}
            <span className="specialty-icon">
              <Icon name={icon} size={28} />
            </span>
            <div className={isLong ? "specialty-text is-long" : "specialty-text"}>
              <h3>
                {first} <span>{second}</span>
              </h3>
              <p>{line}</p>
              <ul className="specialty-facts">
                {facts.map((fact) => (
                  <li key={fact}>
                    <i>
                      <Icon name="check" size={11} stroke={3} />
                    </i>
                    {fact}
                  </li>
                ))}
              </ul>
            </div>
            <Scene />
          </li>
        ))}
      </ul>
    </section>
  );
}
