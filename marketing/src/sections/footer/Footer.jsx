// FOOTER: the logo, its slogan, and where to go
import "./Footer.css";
import Logo from "../../ui/Logo.jsx";

const LINKS = [
  ["Features", "#features"],
  ["How it works", "#how-it-works"],
  ["Pricing", "#pricing"],
  ["Questions", "#questions"],
  ["Contact us", "#contact"],
];

export default function Footer() {
  return (
    <footer className="footer">
      <div>
        <Logo />
        <p>Better Insights Better Experiences.</p>
        <nav aria-label="Footer">
          {LINKS.map(([name, to]) => (
            <a href={to} key={name}>
              {name}
            </a>
          ))}
        </nav>
        <small>© 2026 Rately</small>
      </div>
    </footer>
  );
}
