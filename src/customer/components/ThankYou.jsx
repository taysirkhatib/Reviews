import { SCENE } from "@shop/figures";
import AppBar from "../../ui/AppBar";
import RateCard, { sceneNow } from "./RateCard";
import Divider from "../../ui/Divider";
import { BRAND } from "../../core/brand";
import { langProps } from "../lib/language";

// `low` = the customer gave a low rating (we promise a reply instead of "see you"). lang, words: the language the form
// was in, and its words.
// The badge is a latte with a heart, or just the heart (BRAND.thanksIcon in tenants/<shop>/brand.js), or the shop's own
// picture (SCENE.badge in its figures.js).
export default function ThankYou({ low = false, lang, words }) {
  const latte = BRAND.thanksIcon !== "heart";
  return (
    <RateCard>
      <AppBar />
      <div className="done-badge">
        {SCENE?.badge ? (
          <img src={SCENE.badge} alt="" />
        ) : (
          <svg viewBox="0 0 52 52" aria-hidden="true">
            <circle className="d ring" cx="26" cy="26" r="23" pathLength="100" />
            {latte && (
              <>
                <circle className="d rim" cx="26" cy="26" r="13" pathLength="100" />
                <circle className="d surface" cx="26" cy="26" r="9.5" pathLength="100" />
                <path className="d handle" d="M39 22h3.5a3.5 3.5 0 0 1 0 7H39" pathLength="100" />
              </>
            )}
          <g className="beat">
            <path
              className="d heart"
              transform={`translate(26 26.3) scale(${latte ? 0.85 : 1.4}) translate(-12 -13.2)`}
              d="M12 20s-7-4.2-7-9.5A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.5C19 15.8 12 20 12 20z"
              pathLength="100"
            />
          </g>
        </svg>
        )}
      </div>
      <div className="script stagger" style={{ "--i": 1, ...(lang !== "ar" && sceneNow()?.thanks) }} {...langProps(lang)}>{words.thanks}</div>
      <p className="sub2 stagger" style={{ "--i": 2 }} {...langProps(lang)}>
        {words.thanksText}
        <br />
        {low ? words.soon : "♡"}
      </p>
      <Divider />
    </RateCard>
  );
}
