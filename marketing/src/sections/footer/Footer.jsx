// THE BOTTOM OF THE PAGE: the logo and its slogan, three lists of links, and the name once more, large
import "./Footer.css";
import { DEMO_LINK } from "../../config/site.js";
import Icon from "../../ui/Icon.jsx";
import Logo from "../../ui/Logo.jsx";

const LISTS = [
  {
    title: "What it does",
    links: [
      ["Feedback collection", "#feedback"],
      ["Low reviews on Telegram", "#low-reviews"],
      ["Weekly AI reports", "#ai-reports"],
      ["WhatsApp follow-up", "#follow-up"],
      ["Customers data and loyalty", "#customers"],
      ["Advanced analytics", "#analytics"],
    ],
  },
  {
    title: "Who it’s for",
    links: [
      ["Restaurants", "#shops"],
      ["Coffee shops", "#shops"],
      ["Bakeries", "#shops"],
      ["Drive-thrus", "#shops"],
    ],
  },
  {
    title: "Rately",
    links: [
      ["How it works", "#how-it-works"],
      ["Pricing", "#pricing"],
      ["Questions", "#questions"],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Logo />
          <p>Better Insights Better Experiences.</p>
          <a className="btn-main" href={DEMO_LINK}>
            Book a demo
            <Icon name="chevronRight" size={18} stroke={2.2} />
          </a>
        </div>
        {LISTS.map(({ title, links }) => (
          <nav className={links.length > 4 ? "is-long" : undefined} key={title} aria-label={title}>
            <h3>{title}</h3>
            <div>
              {links.map(([name, to]) => (
                <a href={to} key={name}>
                  {name}
                </a>
              ))}
            </div>
          </nav>
        ))}
      </div>
      <div className="footer-name" aria-hidden="true">
        Rately
      </div>
      <small>© 2026 Rately</small>
    </footer>
  );
}
