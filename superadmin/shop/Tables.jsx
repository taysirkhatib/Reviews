import { useMemo, useState } from "react";
import { mix } from "../../src/core/colours";
import { sideOf } from "../../src/core/look";
import { DESIGNS } from "../../src/core/tables";
import FloorScene, { FloorFrame, hasLight } from "../../src/floor/FloorScene";
import { readFloor, tablesOf } from "../../src/floor/floor";
import { NIGHT } from "../frame/night";
import { EXAMPLE_FLOOR, exampleStates } from "../lib/exampleFloor";
import { usePick } from "../lib/picks";
import { guard } from "../lib/route";
import { plural } from "../lib/text";
import { DownloadAll, TableCodes } from "../popups/TableCodes";
import { Group, Seg, Toggle } from "../ui/Form";
import { Card, Empty, Facts } from "../ui/Parts";
import Select from "../ui/Select";
import WorkButton from "../ui/WorkButton";
import { changedBy, SaveBar, useDraft, useSettings } from "./draft";
import EditFloor, { loadFloor } from "./EditFloor";
import { PartHead } from "./parts";

// TABLES: whether the shop has the Tables page, with a QR code on every table, and in which of the four designs; the floor of
// each branch, drawn here (EditFloor.jsx) or by the shop in its dashboard, and the QR codes of its tables
export default function Tables({ shop }) {
  const { data, settings, waiting } = useSettings(shop);
  const night = NIGHT.use();
  const [editing, setEditing] = useState(null); // { branch, start }: the floor on the drawing board
  if (editing) return <EditFloor shop={shop} {...editing} night={night} onClose={() => setEditing(null)} />;

  const { tables, floor } = data?.changed || {};
  const edit = async (branch) => {
    const { data: start, error } = await loadFloor(branch);
    if (error) return error;
    setEditing({ branch, start });
    return "";
  };
  return (
    <>
      <PartHead shop={shop} section="tables">
        {changedBy(floor && (!tables || floor.at > tables.at) ? floor : tables)}
      </PartHead>
      {waiting || <TablesEditor shop={shop} data={data} settings={settings} onEdit={edit} />}
    </>
  );
}

const LIGHTS = [
  ["day", "Day"],
  ["sunset", "Sunset"],
  ["night", "Night"],
];

function TablesEditor({ shop, data, settings, onEdit }) {
  const draft = useDraft({ shop, part: "tables", saved: settings.tables, at: data.now, send: (tables) => ({ tables }) });
  const { v: tables, set } = draft;
  const floors = useMemo(() => shop.branches.map((b) => ({ ...b, floor: readFloor(data.settings[`floor:${b.id}`]) })), [shop.branches, data.settings]);
  const [picked, pick] = usePick(`${shop.id}/floor`, "");
  const [light, setLight] = useState("night");
  const branch = floors.find((b) => b.id === picked) || floors[0];
  const floor = branch?.floor || EXAMPLE_FLOOR;
  const coded = branch?.floor ? tablesOf(branch.floor) : [];
  const states = useMemo(() => exampleStates(floor), [floor]);
  const side = sideOf(settings.look);
  return (
    <>
      <div className="main-side tables-page">
        <Card
          title="Floor"
          acts={
            <>
              {floors.length > 1 && <Select label="Branch" value={branch.id} onChange={pick} options={floors.map((b) => [b.id, b.name])} />}
              {hasLight(tables.design) && <Seg label="Light" value={light} options={LIGHTS} onChange={setLight} />}
              {branch && (
                <WorkButton kind="small" icon="edit" need="full" work={() => (guard.ask ? guard.ask(() => onEdit(branch)) : onEdit(branch))}>
                  {branch.floor ? "Edit tables" : "Draw the tables"}
                </WorkButton>
              )}
            </>
          }
        >
          <div className="tbl-moods room" data-side={side} style={roomVars(settings.look)}>
            <FloorFrame key={tables.design} design={tables.design} side={side} light={light} drawing={<FloorScene design={tables.design} floor={floor} states={states} />} />
          </div>
          <small>{branch?.floor ? `${branch.name}, with example ratings` : "Not drawn yet: this is an example room"}</small>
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
      {branch && (
        <Card title={`QR codes: ${branch.name}`} acts={coded.length > 0 && <DownloadAll shop={shop} branch={branch} tables={coded} />}>
          {coded.length ? <TableCodes shop={shop} branch={branch} tables={coded} /> : <Empty>Every table gets its code when its floor is saved.</Empty>}
        </Card>
      )}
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
