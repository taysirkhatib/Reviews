// WHY RATELY: the six specialties. Each one is a promise beside its own café scene (scenes/), and a dotted line links it to
// the next one. The words are here.
import "./Features.css";
import Analytics from "./scenes/Analytics.jsx";
import Customers from "./scenes/Customers.jsx";
import Feedback from "./scenes/Feedback.jsx";
import FollowUp from "./scenes/FollowUp.jsx";
import Reports from "./scenes/Reports.jsx";
import TelegramBot from "./scenes/TelegramBot.jsx";
import Icon from "../../ui/Icon.jsx";

// promise: its two lines. facts: the two short ones with a tick
const SPECIALTIES = [
  {
    id: "telegram-bot",
    icon: "bell",
    name: "Low reviews management with Telegram bot",
    promise: ["Hear it before", "Google does."],
    line: "A low rating reaches your team on Telegram right away, with the reason.",
    facts: ["Only low ratings", "One tap marks it done"],
    Scene: TelegramBot,
  },
  {
    id: "reports",
    icon: "spark",
    name: "Weekly AI reports",
    promise: ["Monday, 9:00.", "You know what to fix."],
    line: "What guests loved, what went wrong and what to do first, on one page.",
    facts: ["Weekly for every branch", "Monthly for the whole shop"],
    Scene: Reports,
  },
  {
    id: "analytics",
    icon: "chart",
    name: "Advanced analytics",
    promise: ["Catch a bad Friday", "before a bad month."],
    line: "See the day, the branch and the reason, before it costs you regulars.",
    facts: ["Every branch", "Every day"],
    Scene: Analytics,
  },
  {
    id: "feedback",
    icon: "qr",
    name: "Feedback collection",
    promise: ["They won’t tell you.", "They’ll tell their phone."],
    line: "One scan, a few stars and, when something was wrong, what it was.",
    facts: ["No app to install", "English and Arabic"],
    Scene: Feedback,
  },
  {
    id: "customers",
    icon: "users",
    name: "Customer data and loyalty",
    promise: ["Know every regular", "by name and by cup."],
    line: "Who comes often, what they order, and who stopped coming.",
    facts: ["Every visit", "Their usual order"],
    Scene: Customers,
  },
  {
    id: "follow-up",
    icon: "chat",
    name: "WhatsApp follow-up",
    promise: ["The guest you lost", "is one message away."],
    line: "Sorry, thank you or we miss you: it’s already written. You press send.",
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
      <h2>
        Why Rately? <span>Six specialties.</span>
      </h2>
      <ul className="specialties">
        {SPECIALTIES.map(({ id, icon, name, promise: [first, second], line, facts, Scene }, i) => (
          <li className="specialty" id={id} key={id}>
            {i > 0 && <DottedLine toRight={i % 2 === 1} />}
            <span className="specialty-icon">
              <Icon name={icon} size={28} />
            </span>
            <div className="specialty-text">
              <p className="specialty-name">{name}</p>
              <h3>
                {first} <span>{second}</span>
              </h3>
              <p className="specialty-about">{line}</p>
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
      <p className="features-sample sample">Sample names and numbers</p>
    </section>
  );
}
