import { useLayoutEffect } from "react";
import { SCENE } from "@shop/figures";
import { LOOK } from "@shop/look";
import { PageLogo } from "../../ui/AppBar";
import Card from "../../ui/Card";
import { BRAND } from "../../core/brand";
import { EFFECT } from "../../core/effect";
import { sceneOn } from "../../core/look";
import LineArt from "../../effects/LineArt";

// The card every customer screen sits in (rating form, thank-you, too many ratings, branch closed), and the
// owner login (className "login"): the shared card plus the background lines chosen in Settings > Effects, if any.
// The lines measure the card, so they fit the short login and thank-you cards the same way.
// A shop's own scene (SCENE in tenants/<shop>/figures.js): the wall behind the card, the band along its top, or a card of its
// own with pictures around it (left out when `plain`: a card without the shop's logo).
export const sceneNow = () => sceneOn(SCENE, LOOK, document.documentElement.dataset.side);

export default function RateCard({ className = "", plain = false, children }) {
  const scene = sceneNow();
  useLayoutEffect(() => {
    if (!scene?.wall) return undefined;
    document.body.style.background = scene.wall;
    return () => {
      document.body.style.background = "";
    };
  }, []);
  const lined = EFFECT.lines !== "off";
  const classes = ["rate", lined && "lined", scene?.band && "banded", className].filter(Boolean).join(" ");
  const card = (
    <Card className={classes} style={scene?.card && { ...scene.card, padding: px(scene.pad) }}>
      {lined && <LineArt design={EFFECT.lines} strength={EFFECT.lineStrength} />}
      {scene?.band && <i className="card-band" style={{ background: scene.band }} aria-hidden="true" />}
      <PageLogo.Provider value={BRAND.logo === LOOK.logo ? scene?.logo : null}>{children}</PageLogo.Provider>
    </Card>
  );
  if (!scene?.room || plain) return card;
  const [top, side, bottom] = scene.room;
  return (
    <div className="stage" style={{ margin: px([top - 24, side - 16, bottom - 24]), maxWidth: scene.width }}>
      {scene.art?.map(({ src, style }, i) => (src ? <img key={i} src={src} style={style} alt="" /> : <i key={i} style={style} />))}
      {card}
    </div>
  );
}
const px = (sizes) => sizes.map((size) => `${size}px`).join(" ");
