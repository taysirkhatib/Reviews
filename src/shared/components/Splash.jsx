import AppBar from "./AppBar";
import "./Splash.css";

// SPLASH: the company header pulsing softly on the page background, while the dashboard code or the
// owner's login is loading.
export default function Splash() {
  return (
    <div className="splash" role="status" aria-label="Loading">
      <AppBar />
    </div>
  );
}
