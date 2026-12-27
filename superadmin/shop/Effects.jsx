import { EFFECT_THEMES } from "../../src/config/settings";
import { LINE_DESIGNS } from "../../src/core/effect";
import LineArt from "../../src/effects/LineArt";
import { LINE_ART } from "../../src/effects/lines";
import { THEMES, withPicked } from "../../src/effects/themes";
import { seenLook } from "../lib/shops";
import { ownEffects } from "../lib/start";
import { Group, Seg } from "../ui/Form";
import { Card } from "../ui/Parts";
import { changedBy, Editor, useDraft, useSettings } from "./draft";
import { Phone, RatingPage } from "./Preview";
import { PartHead } from "./parts";

// RATING PAGE > EFFECTS: the fine lines behind the page, and what falls over it
export default function Effects({ shop }) {
  const { data, settings, waiting } = useSettings(shop);
  return (
    <>
      <PartHead shop={shop} section="effects">
        {changedBy(data?.changed.effects)}
      </PartHead>
      {waiting || <EffectsEditor shop={shop} settings={settings} at={data.now} />}
    </>
  );
}

const AMOUNTS = [
  ["subtle", "Subtle"],
  ["normal", "Normal"],
  ["lively", "Lively"],
];
const SIZE = [300, 460]; // the page the small pictures of the lines are drawn for

function EffectsEditor({ shop, settings, at }) {
  const look = seenLook(shop.slug, settings.look);
  const draft = useDraft({ shop, part: "effects", saved: settings.effect, at, send: (effect) => ({ effect }) });
  const { v: effect, set } = draft;
  // the shop's own themes only where its folder has some
  const themes = { ...THEMES, ...ownEffects(shop.slug) };
  const theme = themes[effect.theme] ? effect.theme : "off";
  // which pictures of its own theme fall
  const own = themes[theme]?.pick ? themes[theme] : null;
  const picked = own ? withPicked(own, effect.icons).icons.map((icon) => icon.id) : [];
  function pick(id) {
    const next = own.icons.map((icon) => icon.id).filter((other) => (other === id ? !picked.includes(id) : picked.includes(other)));
    if (next.length) set({ icons: next.length === own.icons.length ? null : next });
  }
  const page = { background: look.page };
  return (
    <Editor
      draft={draft}
      preview={
        <Phone look={look} effect={effect} slug={shop.slug}>
          <RatingPage settings={settings} name={shop.name} />
        </Phone>
      }
    >
      <Card title="Background lines">
        <div className="picks">
          {["off", ...LINE_DESIGNS].map((id) => (
            <button key={id} type="button" aria-pressed={effect.lines === id} onClick={() => set({ lines: id })}>
              <span style={{ ...page, "--fx-line": look.stars }}>{id !== "off" && <LineArt design={id} size={SIZE} strength={1} />}</span>
              {id === "off" ? "None" : LINE_ART[id].name}
            </button>
          ))}
        </div>
        <Group label="How strong">
          <span className="range">
            <input
              type="range"
              aria-label="How strong"
              min="20"
              max="100"
              step="5"
              disabled={effect.lines === "off"}
              value={Math.round(effect.lineStrength * 100)}
              onChange={(event) => set({ lineStrength: Number(event.target.value) / 100 })}
            />
            <output>{Math.round(effect.lineStrength * 100)}%</output>
          </span>
        </Group>
      </Card>
      <Card title="Falling pictures">
        <div className="picks">
          <button type="button" aria-pressed={theme === "off"} onClick={() => set({ theme: "off" })}>
            <span style={page} />
            Off
          </button>
          {EFFECT_THEMES.filter((id) => themes[id]).map((id) => (
            <button key={id} type="button" aria-pressed={theme === id} onClick={() => set({ theme: id })}>
              <span className="pics" style={page}>
                {themes[id].icons.slice(0, 4).map((icon) => (
                  <img key={icon.src} src={icon.src} alt="" />
                ))}
              </span>
              {id === "brand" ? shop.name : themes[id].name}
            </button>
          ))}
        </div>
        {own && (
          <div className="picks tiny" role="group" aria-label="Which pictures fall">
            {own.icons.map((icon) => (
              <button key={icon.id} type="button" aria-pressed={picked.includes(icon.id)} onClick={() => pick(icon.id)}>
                <span className="pics" style={page}>
                  <img src={icon.src} alt="" />
                </span>
                {icon.label}
              </button>
            ))}
          </div>
        )}
        {theme !== "off" && <Seg label="How many" value={effect.strength} onChange={(strength) => set({ strength })} options={AMOUNTS} />}
      </Card>
    </Editor>
  );
}
