import { useMemo, useState } from "react";
import { mix } from "../../src/core/colours";
import { sideOf } from "../../src/core/look";
import { DESIGNS } from "../../src/core/tables";
import FloorScene, { FloorFrame, hasLight } from "../../src/floor/FloorScene";
import { readFloor, tablesOf } from "../../src/floor/floor";
import { EXAMPLE_FLOOR, exampleStates } from "../lib/exampleFloor";
import { usePick } from "../lib/picks";
import { plural } from "../lib/text";
import { Group, Seg, Toggle } from "../ui/Form";
import { Card, Facts } from "../ui/Parts";
import Select from "../ui/Select";
import { changedBy, SaveBar, useDraft, useSettings } from "./draft";
import { PartHead } from "./parts";

// BRANCHES > TABLES: whether the shop has the Tables page, with a QR code on every table, and in which of the four designs.
// The floor itself is drawn by the shop, in its dashboard
export default function Tables({ shop }) {
  const { data, settings, waiting } = useSettings(shop);
  return (
    <>
      <PartHead shop={shop} section="tables">
        {changedBy(data?.changed.tables)}
      </PartHead>
      {waiting || <TablesEditor shop={shop} data={data} settings={settings} />}
    </>
  );
}

const LIGHTS = [
  ["day", "Day"],
  ["sunset", "Sunset"],
  ["night", "Night"],
];

function TablesEditor({ shop, data, settings }) {
  const draft = useDraft({ shop, part: "tables", saved: settings.tables, at: data.now, send: (tables) => ({ tables }) });
  const { v: tables, set } = draft;
  const floors = useMemo(() => shop.branches.map((b) => ({ ...b, floor: readFloor(data.settings[`floor:${b.id}`]) })), [shop.branches, data.settings]);
  const drawn = floors.filter((b) => b.floor);
  const [picked, pick] = usePick(`${shop.id}/floor`, "");
  const [light, setLight] = useState("night");
  const own = drawn.find((b) => b.id === picked) || drawn[0];
  const floor = own?.floor || EXAMPLE_FLOOR;
  const states = useMemo(() => exampleStates(floor), [floor]);
  const side = sideOf(settings.look);
  return (
    <>
      <div className="main-side tables-page">
        <Card
          title="Preview"
          acts={
            <>
              {drawn.length > 1 && <Select label="Branch" value={own.id} onChange={pick} options={drawn.map((b) => [b.id, b.name])} />}
              {hasLight(tables.design) && <Seg label="Light" value={light} options={LIGHTS} onChange={setLight} />}
            </>
          }
        >
          <div className="tbl-moods room" data-side={side} style={roomVars(settings.look)}>
            <FloorFrame key={tables.design} design={tables.design} side={side} light={light} drawing={<FloorScene design={tables.design} floor={floor} states={states} />} />
          </div>
          <small>{own ? `${own.name}, with example ratings` : "An example room, with example ratings"}</small>
        </Card>
        <fieldset className="col" disabled={draft.locked}>
          <Card title="Tables page">
            <Toggle on={tables.on} title="Show it in the shop's dashboard" text="For its owner and managers" onChange={(on) => set({ on })} />
            <Group label="Design">
              <div className="fonts designs">
                {DESIGNS.map(([id, name]) => (
                  <button key={id} type="button" aria-pressed={tables.design === id} onClick={() => set({ design: id })}>
                    <b>{name}</b>
                  </button>
                ))}
              </div>
            </Group>
          </Card>
          <Card title="Floors">
            <Facts rows={floors.map((b) => [b.name, b.floor ? plural(tablesOf(b.floor).length, "table") : "Not drawn yet"])} />
          </Card>
        </fieldset>
      </div>
      <div className="save-bar">
        <SaveBar draft={draft} />
      </div>
    </>
  );
}

// the colours of the shop's dashboard, as the drawing asks for them (src/floor/scene.css)
const roomVars = ({ page, card, text, stars }) => ({
  "--panel": card,
  "--ink": text,
  "--text": text,
  "--accent": stars,
  "--muted": mix(text, card, 0.3),
  "--raised": mix(card, text, 0.07),
  "--surface-glow": mix(page, card, 0.6),
  "--font-body": "Montserrat, 'Plus Jakarta Sans', sans-serif",
  "--font-script": "Allura, 'Segoe Script', serif",
});
