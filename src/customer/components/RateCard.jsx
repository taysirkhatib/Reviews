import Card from "../../ui/Card";
import { EFFECT } from "../../core/effect";
import LineArt from "../../effects/LineArt";

// The card every customer screen sits in (rating form, thank-you, too many ratings, branch closed), and the
// owner login (className "login"): the shared card plus the background lines chosen in Settings > Effects, if any.
// The lines measure the card, so they fit the short login and thank-you cards the same way.
export default function RateCard({ className = "", children }) {
  const lined = EFFECT.lines !== "off";
  const classes = ["rate", lined && "lined", className].filter(Boolean).join(" ");
  return (
    <Card className={classes}>
      {lined && <LineArt design={EFFECT.lines} strength={EFFECT.lineStrength} />}
      {children}
    </Card>
  );
}
