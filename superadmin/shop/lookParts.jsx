import { COLOURS, sideOf } from "../../src/core/look";
import { FONTS, PALETTES } from "../lib/choices";
import { pickLogo } from "../lib/logo";
import { folderLogos } from "../lib/start";
import { Seg } from "../ui/Form";
import Icon from "../ui/Icon";
import { Button } from "../ui/Parts";
import { useWork } from "../ui/Popup";
import { toast } from "../ui/Toast";

// CHOICES THE LOOK PAGE AND THE STEPS OF A NEW SHOP SHARE. onPick gets what changes in the look; `own` is the design of a
// shop whose rating page is made in its own folder (ownDesign in lib/start.js)
const sameColours = (a, b) => COLOURS.every((part) => a[part] === b[part]);
export function ColourSets({ look, own, onPick }) {
  const ready = Object.values(PALETTES);
  const sets = own ? [{ ...own, name: "Own design" }, ...ready.filter((set) => !sameColours(set, own))] : ready;
  return (
    <div className="sets">
      {sets.map((set) => (
        <button key={set.name} type="button" aria-pressed={sameColours(set, look)} onClick={() => onPick(Object.fromEntries(COLOURS.map((part) => [part, set[part]])))}>
          <span style={{ background: set.page }}>
            <i style={{ background: set.card }} />
            <i style={{ background: set.stars }} />
            <i style={{ background: set.button }} />
          </span>
          {set.name}
        </button>
      ))}
    </div>
  );
}

// the side of the design that guests see: as it was made ("" in the look), or its other one
export function DarkLight({ look, own, onPick }) {
  const made = sideOf(own || look);
  return (
    <Seg
      label="Rating page"
      value={look.mode || made}
      onChange={(side) => onPick({ mode: side === made ? "" : side })}
      options={[
        ["dark", "Dark"],
        ["light", "Light"],
      ]}
    />
  );
}

export const Lettering = ({ look, name, onPick }) => (
  <div className="fonts" role="group" aria-label="Lettering of the name">
    {Object.entries(FONTS).map(([font, title]) => (
      <button key={font} type="button" aria-pressed={look.font === font} onClick={() => onPick({ font })}>
        <b style={{ fontFamily: `'${font}'` }}>{name.slice(0, 14)}</b>
        <small>{title}</small>
      </button>
    ))}
  </div>
);

export function LogoButtons({ look, onPick }) {
  const { busy, run } = useWork();
  function picked(event) {
    const [file] = event.target.files;
    event.target.value = ""; // so the same file can be picked again
    if (!file) return;
    run(async () => {
      const { data, error } = await pickLogo(file);
      if (error) return toast(error);
      onPick({ logo: data });
    });
  }
  return (
    <div className="acts">
      <label className="btn line file">
        <Icon name="upload" size={17} />
        {look.logo ? "Change logo" : "Upload logo"}
        <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={busy} onChange={picked} />
      </label>
      {look.logo && !folderLogos.has(look.logo) && (
        <Button kind="line" onClick={() => onPick({ logo: "" })}>
          Remove
        </Button>
      )}
    </div>
  );
}
