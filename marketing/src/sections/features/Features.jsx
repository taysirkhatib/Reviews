// WHY RATELY: the six specialties. The words are here; each one stands beside its own café scene (scenes/), and a dotted
// line links it to the next one.
import "./Features.css";
import Analytics from "./scenes/Analytics.jsx";
import Customers from "./scenes/Customers.jsx";
import Feedback from "./scenes/Feedback.jsx";
import FollowUp from "./scenes/FollowUp.jsx";
import Reports from "./scenes/Reports.jsx";
import TelegramBot from "./scenes/TelegramBot.jsx";
import { SharedPaints } from "./scenes/parts.jsx";
import Icon from "../../ui/Icon.jsx";

const SPECIALTIES = [
  {
    id: "telegram-bot",
    icon: "bell",
    name: ["Low reviews management", "with Telegram bot"],
    why: "Because bad news can’t wait.",
    facts: ["Only low ratings", "One tap marks it done"],
    Scene: TelegramBot,
  },
  {
    id: "reports",
    icon: "spark",
    name: ["Weekly", "AI reports"],
    why: "Because you have a shop to run.",
    facts: ["Every Monday, 9:00", "Monthly too, on the 1st"],
    Scene: Reports,
  },
  {
    id: "analytics",
    icon: "chart",
    name: ["Advanced", "analytics"],
    why: "Because improving means preventing incidents.",
    facts: ["Every branch", "Every day"],
    Scene: Analytics,
  },
  {
    id: "feedback",
    icon: "qr",
    name: ["Feedback", "collection"],
    why: "Because unhappy guests rarely tell you.",
    facts: ["One scan, no app", "English and Arabic"],
    Scene: Feedback,
  },
  {
    id: "customers",
    icon: "users",
    name: ["Customer data", "and loyalty"],
    why: "Because regulars love to be remembered.",
    facts: ["Every visit", "Their usual order"],
    Scene: Customers,
  },
  {
    id: "follow-up",
    icon: "chat",
    name: ["WhatsApp", "follow-up"],
    why: "Because one kind message brings them back.",
    facts: ["Ready messages", "From your own number"],
    Scene: FollowUp,
  },
];

// From the icon of the specialty before to this one's; the even ones have their scene on the right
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
      <SharedPaints />
      <h2>
        Why Rately? <span>Six specialties.</span>
      </h2>
      <ul className="specialties">
        {SPECIALTIES.map(({ id, icon, name: [first, second], why, facts, Scene }, i) => (
          <li className="specialty" id={id} key={id}>
            {i > 0 && <DottedLine toRight={i % 2 === 1} />}
            <span className="specialty-icon">
              <Icon name={icon} size={28} />
            </span>
            <div className="specialty-text">
              <h3>
                {first} <span>{second}</span>
              </h3>
              <p className="specialty-why">{why}</p>
              <ul className="specialty-facts">
                {facts.map((fact) => (
                  <li key={fact}>
                    <i>
                      <Icon name="check" size={14} stroke={3} />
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
      <p className="features-note">Sample names and numbers</p>
    </section>
  );
}
