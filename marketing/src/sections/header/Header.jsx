import { useEffect, useState } from "react";
import "./Header.css";
import Icon from "../../ui/Icon.jsx";
import Logo from "../../ui/Logo.jsx";
import { CONTACT_LINK, SIGN_IN_LINK } from "../../config/site.js";

const FEATURES = [
  { icon: "bell", title: "Low reviews management", line: "With Telegram bot", to: "#telegram-bot" },
  { icon: "spark", title: "Weekly AI reports", line: "Every Monday, 9:00", to: "#reports" },
  { icon: "trend", title: "Advanced analytics", line: "Improve, prevent incidents", to: "#analytics" },
  { icon: "star", title: "Feedback collection", line: "One scan, no app", to: "#feedback" },
  { icon: "users", title: "Customer data and loyalty", line: "Every visit, their usual order", to: "#customers" },
  { icon: "chat", title: "WhatsApp follow-up", line: "Ready messages", to: "#follow-up" },
];

const SHOPS = [
  { icon: "coffee", title: "Cafés" },
  { icon: "food", title: "Restaurants" },
  { icon: "cake", title: "Bakeries" },
  { icon: "scissors", title: "Salons" },
  { icon: "car", title: "Drive-thrus" },
  { icon: "bag", title: "Shops" },
];

// A menu button and the panel it opens
function Drop({ label, isOpen, onToggle, children }) {
  return (
    <div className="nav-drop">
      <button type="button" className="nav-link" aria-expanded={isOpen} onClick={onToggle}>
        {label}
        <Icon name="chevronDown" size={15} stroke={2.2} style={{ transition: "rotate .25s", rotate: isOpen ? "180deg" : "0deg" }} />
      </button>
      {isOpen && children}
    </div>
  );
}

export default function Header({ demo }) {
  const [open, setOpen] = useState(""); // "", "features", "shops" or "phone"
  const toggle = (name) => setOpen((now) => (now === name ? "" : name));
  const close = () => setOpen("");
  // "How it works" plays the short demo on the first screen (the demo scrolls to its cards, so the link must not)
  const howItWorks = (event) => {
    event.preventDefault();
    close();
    if (!demo.playing) demo.toggleDemo();
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <div className="top-bar">
        <a href="#week-report" onClick={demo.showReport}>
          <Icon name="spark" size={17} />
          <span>
            <b>New:</b> your week in one page, every Monday at 9:00
          </span>
          <Icon name="chevronRight" size={16} stroke={2.4} />
        </a>
      </div>
      <header className="nav">
        <div className="nav-row">
          <a href="#top" aria-label="Rately home" className="nav-logo">
            <Logo />
          </a>
          <nav aria-label="Main">
            <Drop label="Features" isOpen={open === "features"} onToggle={() => toggle("features")}>
              <div className="nav-panel wide">
                {FEATURES.map(({ icon, title, line, to }) => (
                  <a key={title} href={to} onClick={close}>
                    <span className="icon-box">
                      <Icon name={icon} size={19} />
                    </span>
                    <span>
                      <b>{title}</b>
                      <small>{line}</small>
                    </span>
                  </a>
                ))}
              </div>
            </Drop>
            <a className="nav-link" href="#top" onClick={howItWorks}>
              How it works
            </a>
            <a className="nav-link" href="#reports">
              AI reports
            </a>
            <Drop label="Who it’s for" isOpen={open === "shops"} onToggle={() => toggle("shops")}>
              <div className="nav-panel">
                {SHOPS.map(({ icon, title }) => (
                  <a key={title} href="#shops" onClick={close}>
                    <span className="icon-box">
                      <Icon name={icon} size={19} />
                    </span>
                    <b>{title}</b>
                  </a>
                ))}
              </div>
            </Drop>
          </nav>
          <div className="nav-end">
            <a className="nav-link nav-signin" href={SIGN_IN_LINK}>
              Sign in
            </a>
            <a className="btn-line btn-small" href={CONTACT_LINK}>
              Contact us
            </a>
            <button type="button" className="btn-main btn-small" onClick={demo.toggleDemo}>
              <Icon name={demo.playing ? "stop" : "play"} size={17} />
              {demo.playing ? "Stop demo" : "Watch demo"}
            </button>
            <button type="button" className="nav-burger" aria-label="Menu" aria-expanded={open === "phone"} onClick={() => toggle("phone")}>
              <Icon name="menu" size={24} />
            </button>
          </div>
          {open === "phone" && (
            <div className="nav-mobile">
              {[
                ["Features", "#features"],
                ["How it works", "#top", howItWorks],
                ["AI reports", "#reports"],
                ["Who it’s for", "#shops"],
                ["Sign in", SIGN_IN_LINK],
                ["Contact us", CONTACT_LINK],
              ].map(([label, to, onClick = close]) => (
                <a key={label} href={to} onClick={onClick}>
                  {label}
                  <Icon name="chevronRight" size={18} />
                </a>
              ))}
            </div>
          )}
        </div>
      </header>
      {open && <button type="button" className="nav-veil" aria-label="Close menu" onClick={close} />}
    </>
  );
}
