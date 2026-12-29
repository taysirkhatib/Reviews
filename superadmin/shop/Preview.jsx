import { createContext, useContext } from "react";
import { WORDS } from "@shop/language";
import { langOf, nameParts, nameProps } from "../../src/core/look";
import FallingLayer from "../../src/effects/FallingLayer";
import LineArt from "../../src/effects/LineArt";
import OrderPicture from "../../src/effects/OrderPicture";
import { PICKS } from "../../src/core/orderTypes";
import { lookVars } from "../lib/colours";
import { folderLogos, ownEffects, sceneOf } from "../lib/start";
import { rating, seenLook, totalOf } from "../lib/shops";
import { num, plural } from "../lib/text";
import Icon from "../ui/Icon";
import { ShopLogo, StarRow } from "../ui/Parts";

// THE SHOP'S PAGES IN SMALL, in its own look, while they are being changed: the rating page and the reviews page in a
// phone, and its dashboard. The settings are those of lib/start.js; the styles are in styles/phone.css.

// what the shop's folder draws around its card (SCENE in tenants/<shop>/figures.js), or null: <Phone> has it for the page in it
const Scene = createContext(null);

// `mood`: what the guest did so far. "good" and "low" = every question rated (the line under the phone box follows it),
// "done" = the page after sending, "how" = the takeaway / delivery code's first screen; without it, a page half filled in
export const MOODS = [
  ["good", "Good stars"],
  ["low", "Low stars"],
  ["done", "After sending"],
];
const STARS = { good: [5, 4, 5, 5, 4], low: [2, 4, 3, 4, 5], "": [5, 4, 0, 0, 0] };

// the boxes in the order of the page: the shop's own ones come before the name and the phone
const isContact = (field) => ["name", "phone"].includes(field.key);
export const inPageOrder = (fields) => [...fields.filter((f) => !isContact(f)), ...fields.filter(isContact)];

export function RatingPage({ settings, name, lang = "en", mood = "" }) {
  const { look, words, questions, fields, figures } = settings;
  const scene = useContext(Scene);
  const ar = lang === "ar";
  const fixed = WORDS[lang];
  const say = ([en, arabic]) => (ar && arabic) || en;
  const labelOf = (item) => (ar && item.labelAr) || item.label;
  const side = ar ? { dir: "rtl", lang: "ar" } : {};
  const shown = inPageOrder(fields).filter((f) => f.shown);
  if (mood === "done") {
    return (
      <>
        <Brand look={look} name={name} />
        <div className="p-done" {...side}>
          {scene?.badge ? <img src={scene.badge} alt="" /> : <Icon name="heart" size={34} />}
          <p className={ar ? "" : "p-script"} style={ar ? undefined : scene?.thanks}>{say(words.thanks)}</p>
          <span>{say(words.text)}</span>
          <span>{say(words.soon)}</span>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="p-lang">
        <i className={ar ? "" : "on"}>EN</i>
        <i className={ar ? "on" : ""}>AR</i>
      </div>
      <Brand look={look} name={name} />
      <p className="p-script" style={scene?.say}>{words.line}</p>
      {mood === "how" ? (
        <div className="p-how" {...side}>
          <b>{fixed.how}</b>
          {PICKS.map(({ key }) => (
            <span key={key}>
              <OrderPicture of={key} />
              {fixed[key]}
            </span>
          ))}
        </div>
      ) : (
        <div className="p-form" {...side}>
          {questions.map((q, i) => (
            <Asked
              key={q.key}
              icon={q.icon}
              figure={figures?.[q.key]}
              name={labelOf(q) || "New question"}
              optional={!q.required && fixed.optional}
              stars={STARS[mood][i]}
            >
              {mood === "low" && !i && q.reasons.length > 0 && (
                <div className="p-why">
                  <b>{fixed.whyLabel}</b>
                  <span>
                    {fixed.whyPick}
                    <Icon name="down" size={12} />
                  </span>
                </div>
              )}
            </Asked>
          ))}
          {shown.map((f) => (
            <div key={f.key} className="p-box">
              <Icon name={f.icon} size={13} />
              <span>{labelOf(f) || "New box"}</span>
            </div>
          ))}
          {shown.some(isContact) && <p className="p-note">{say(mood === "low" ? words.low : words.good)}</p>}
          <div className="p-send">{say(words.send)}</div>
        </div>
      )}
    </>
  );
}
const Asked = ({ icon, figure, name, optional, stars, children }) => (
  <>
    <div className={figure ? "p-q figured" : "p-q"}>
      <span>
        {icon && <Icon name={icon} size={13} />}
        {name}
        {optional && <em>{optional}</em>}
      </span>
      <StarRow value={stars} size={21} />
      {figure && <img className="p-figure" src={figure.src} style={figure.style} alt="" />}
    </div>
    {children}
  </>
);
function Brand({ look, name }) {
  const scene = useContext(Scene);
  const own = folderLogos.has(look.logo) && scene?.logo;
  const [word, mark] = look.title ? nameParts(look.title) : [name || "Shop name", ""];
  return (
    <div className="p-brand">
      {look.logo ? (
        <img className="p-logo" src={own?.src || look.logo} style={own?.style} alt="Logo" />
      ) : (
        <b {...nameProps(word)}>
          {word}
          {mark && <sup>{mark}</sup>}
        </b>
      )}
      {look.subtitle && <small lang={langOf(look.subtitle)}>{look.subtitle}</small>}
    </div>
  );
}

// `rows`: every day of the shop (daysOf in lib/shops.js), `best`: { name, avg } of its best question, `picks`: how many comments
// its owner chose
export function ReviewsPage({ page, look, name, rows, best, picks }) {
  const all = totalOf(rows);
  return (
    <>
      <Brand look={look} name={name} />
      <h4>{page.heading}</h4>
      <div className="p-avg">
        <b>{rating(all.avg)}</b>
        <div>
          <StarRow value={all.avg} size={15} />
          <small>{plural(all.n, "review")}</small>
        </div>
      </div>
      {page.showBadges && (
        <div className="p-badges">
          <span>
            <b>{num(all.n)}</b>reviews
          </span>
          {best && (
            <span>
              <b>{rating(best.avg)}</b>
              {best.name}
            </span>
          )}
          <span>
            <b>{num(all.stars[4])}</b>five stars
          </span>
        </div>
      )}
      {page.showComments && picks > 0 && (
        <div className="p-comments">
          {Array.from({ length: Math.min(3, picks) }, (_, i) => (
            <div key={i}>
              <i />
              <i />
            </div>
          ))}
        </div>
      )}
      <div className="p-cta">
        <b>{page.ctaTitle}</b>
        <span>{page.ctaText}</span>
        <div className="p-send">{page.ctaButton}</div>
      </div>
    </>
  );
}

// the phone around it, with the shop's lines and falling pictures (`effect` as it is saved), and the scene its folder draws
// around the card (not on the reviews page: `plain`)
export function Phone({ look, effect, slug, label = "Live preview", plain = false, children }) {
  const scene = plain ? null : sceneOf(slug, look);
  const lines = effect.lines !== "off" && <LineArt design={effect.lines} strength={effect.lineStrength} />;
  const page = <Scene.Provider value={scene}>{children}</Scene.Provider>;
  return (
    <div className="phone" role="img" aria-label={label}>
      <div
        className={["screen", scene?.band && "scene", scene?.room && "staged"].filter(Boolean).join(" ")}
        style={{ ...lookVars(seenLook(slug, look)), ...(scene && { background: scene.wall, "--p-script": scene.script, "--p-letters": scene.letters }) }}
      >
        {scene?.room ? (
          <div className="p-page" style={{ padding: small(scene.room) }}>
            <div className="p-card" style={{ padding: small(scene.pad) }}>
              <div className="p-set">
                {scene.art?.map(({ src, style }, i) => (src ? <img key={i} src={src} style={style} alt="" /> : <i key={i} style={style} />))}
                <i className="p-paper" style={scene.card} />
              </div>
              {lines}
              {page}
            </div>
          </div>
        ) : (
          <>
            {lines}
            <div className="p-page">{page}</div>
          </>
        )}
        {scene?.band && <i className="p-band" style={{ background: scene.band }} />}
        <FallingLayer contained theme={ownEffects(slug)[effect.theme] || effect.theme} strength={effect.strength} icons={effect.icons} />
      </div>
    </div>
  );
}

// (a real phone's sizes in this one: the same number as `zoom` in styles/phone.css)
const small = (sizes) => sizes.map((size) => `${size * 0.7}px`).join(" ");

// the shop's own dashboard in the same colours, under the tab guests and owners see in their browser. `rows`: its last 7 days
const MENU = ["grid", "list", "phone", "users", "calendar", "store"];
export function Mini({ shop, look, rows }) {
  const week = totalOf(rows);
  const top = Math.max(...rows.map((r) => r.n), 1);
  const name = look.title || shop.name;
  return (
    <div className="mini" role="img" aria-label="Its browser tab and dashboard" style={lookVars(look)}>
      <div className="mini-tab">
        <ShopLogo shop={shop} look={look} size={18} />
        <span>{name}</span>
        <Icon name="close" size={11} />
      </div>
      <div className="mini-body">
        <div className="mini-side">
          {MENU.map((icon, i) => (
            <i key={icon} className={i ? "" : "on"}>
              <Icon name={icon} size={14} />
            </i>
          ))}
        </div>
        <div className="mini-main">
          <b className="mini-name">{name}</b>
          <div className="mini-two">
            <p>
              <small>Average</small>
              <b>{rating(week.avg)}</b>
            </p>
            <p>
              <small>Reviews</small>
              <b>{num(week.n)}</b>
            </p>
          </div>
          <div className="mini-box">
            <small>This week</small>
            <div className="mini-bars">
              {rows.map((r) => (
                <i key={r.day} style={{ height: `${Math.max(4, (r.n / top) * 100)}%` }} />
              ))}
            </div>
          </div>
          <div className="mini-box mini-rows">
            {[5, 4, 2].map((stars) => (
              <p key={stars}>
                <StarRow value={stars} size={11} />
                <i />
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
