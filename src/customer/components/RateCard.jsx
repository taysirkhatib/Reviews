import Card from "../../ui/Card";
import { EFFECT } from "../../core/effect";
import LineArt from "../../effects/LineArt";

// The card every customer screen sits in (rating form, thank-you, too many ratings, branch closed): the shared
// card plus the background lines chosen in Settings > Effects, if any.
export default function RateCard({ children }) {
  const lined = EFFECT.lines !== "off";
  return (
    <Card className={lined ? "rate lined" : "rate"}>
      {lined && <LineArt design={EFFECT.lines} strength={EFFECT.lineStrength} />}
      {children}
    </Card>
  );
}
