import { SUBTITLE_MAX, TITLE_MAX } from "../../src/core/look";
import { lookVars, readable } from "../lib/colours";
import { useDays } from "../lib/data";
import { sendLogo } from "../lib/logo";
import { usePick } from "../lib/picks";
import { daysOf, seenLook } from "../lib/shops";
import { ownDesign } from "../lib/start";
import { Field, Input, Seg } from "../ui/Form";
import { Card } from "../ui/Parts";
import { changedBy, Editor, useDraft, useSettings } from "./draft";
import { ColourSets, DarkLight, Lettering, LogoButtons } from "./lookParts";
import { Mini, Phone, RatingPage } from "./Preview";
import { PartHead } from "./parts";

// RATING PAGE > LOOK: the colours, the logo and the lettering, on its rating page, its dashboard and its browser tab. A shop
// whose rating page is designed in its own folder (tenants/<shop>/) keeps that design: the colours here are its dashboard's
export default function Look({ shop }) {
  const { data, settings, waiting } = useSettings(shop);
  return (
    <>
      <PartHead shop={shop} section="look">
        {changedBy(data?.changed.look)}
      </PartHead>
      {waiting || <LookEditor shop={shop} settings={settings} at={data.now} />}
    </>
  );
}

const COLOURS = { page: "Background", card: "Boxes", text: "Text", stars: "Stars and lines", button: "Button", onButton: "Words on the button" };
function LookEditor({ shop, settings, at }) {
  const draft = useDraft({
    shop,
    part: "look",
    saved: settings.look,
    at,
    ready: (look) => sendLogo(shop.id, look),
    send: (look) => ({ look }),
  });
  const { v: look, set } = draft;
  const own = ownDesign(shop.slug);
  const [side, setSide] = usePick("look/preview", "page");
  const days = useDays(shop).data;
  // the preview shows what is being changed
  const change = (where) => (more) => {
    setSide(where);
    set(more);
  };
  const recolour = own ? change("dash") : set;
  return (
    <Editor
      draft={draft}
      preview={
        <>
          <Seg
            className="wide"
            label="Preview"
            value={side}
            onChange={setSide}
            options={[
              ["page", "Rating page"],
              ["dash", "Dashboard"],
            ]}
          />
          {side === "dash" ? (
            <Mini shop={shop} look={look} rows={daysOf(days?.rows || [], "all", 7)} />
          ) : (
            <Phone look={look} effect={settings.effect} slug={shop.slug}>
              <RatingPage settings={{ ...settings, look }} name={shop.name} />
            </Phone>
          )}
        </>
      }
    >
      <Card title="Rating page" acts={<DarkLight look={look} own={own} onPick={change("page")} />} />
      <Card title={own ? "Dashboard colour sets" : "Ready colour sets"}>
        <ColourSets look={look} own={own} onPick={(colours) => recolour(own ? colours : { ...colours, mode: "" })} />
      </Card>
      <Card title={own ? "Dashboard colours" : "Colours"}>
        <div className="colours">
          {Object.entries(COLOURS).map(([part, name]) => (
            <label key={part} className="colour">
              <input type="color" value={look[part]} onChange={(event) => recolour({ [part]: event.target.value })} />
              <span>
                {name}
                <small>{look[part]}</small>
              </span>
            </label>
          ))}
        </div>
        <HardToRead look={look} />
      </Card>
      <Card title="Logo and name">
        <div className="logo-row">
          <div className="logo-box" style={lookVars(seenLook(shop.slug, look))}>
            {look.logo ? <img src={look.logo} alt="The shop's logo" /> : <b>{look.title || shop.name}</b>}
          </div>
          <LogoButtons look={look} onPick={set} />
        </div>
        <div className="grid2">
          <Field label="Name on the page">
            <Input maxLength={TITLE_MAX} placeholder={shop.name} value={look.title} onChange={(title) => set({ title })} />
          </Field>
          <Field label="Small line under it">
            <Input maxLength={SUBTITLE_MAX} value={look.subtitle} onChange={(subtitle) => set({ subtitle })} />
          </Field>
        </div>
        <Lettering look={look} name={look.title || shop.name} onPick={set} />
      </Card>
    </Editor>
  );
}

function HardToRead({ look }) {
  const bad = [
    Math.min(readable(look.text, look.page), readable(look.text, look.card)) < 4.5 && "The text is hard to read on the background.",
    readable(look.stars, look.card) < 2.2 && "The stars are hard to see.",
    readable(look.onButton, look.button) < 4.5 && "The words on the button are hard to read.",
  ].filter(Boolean);
  return bad.length > 0 && <p className="note red">{bad.join(" ")}</p>;
}
