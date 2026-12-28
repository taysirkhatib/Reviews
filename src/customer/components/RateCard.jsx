import { useLayoutEffect } from "react";
import { SCENE } from "@shop/figures";
import Card from "../../ui/Card";
import { EFFECT } from "../../core/effect";
import LineArt from "../../effects/LineArt";

// The card every customer screen sits in (rating form, thank-you, too many ratings, branch closed), and the
// owner login (className "login"): the shared card plus the background lines chosen in Settings > Effects, if any.
// The lines measure the card, so they fit the short login and thank-you cards the same way.
// A shop's own scene (SCENE in tenants/<shop>/figures.js): the wall behind the card and the band along its top.
export default function RateCard({ className = "", children }) {
  useLayoutEffect(() => {
    if (!SCENE) return undefined;
    document.body.style.background = SCENE.wall;
    return () => {
      document.body.style.background = "";
    };
  }, []);
  const lined = EFFECT.lines !== "off";
  const classes = ["rate", lined && "lined", SCENE && "banded", className].filter(Boolean).join(" ");
  return (
    <Card className={classes}>
      {lined && <LineArt design={EFFECT.lines} strength={EFFECT.lineStrength} />}
      {SCENE && <i className="card-band" style={{ background: SCENE.band }} aria-hidden="true" />}
      {children}
    </Card>
  );
}
