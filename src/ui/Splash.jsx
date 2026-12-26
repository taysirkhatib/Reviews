import { BRAND } from "../core/brand";
import AppBar from "./AppBar";
import "./Splash.css";

// SPLASH: the company header pulsing softly on the page background, while the dashboard code or the
// owner's login is loading. A shop without a folder of its own has no name or colours until the database has answered
// (src/main.jsx): plain grey stars on white meanwhile.
export default function Splash() {
  return (
    <div className={BRAND.name ? "splash" : "splash plain"} role="status" aria-label="Loading">
      {BRAND.name ? <AppBar /> : "★★★★★"}
    </div>
  );
}
