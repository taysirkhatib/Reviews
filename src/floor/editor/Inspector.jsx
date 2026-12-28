import Icon from "../../ui/Icon";
import { NAME_MAX, WORD_MAX, isOut, tablesOf, titleOf } from "../floor";
import { inWall, lengthOf } from "./floorEdit";

const metres = (cm) => (cm / 100).toFixed(1);
const NAMES = { wall: "Wall", counter: "Counter", sofa: "Sofa", door: "Door", window: "Window", plant: "Plant", text: "Label" };

function Step({ label, value, unit, onStep }) {
  return (
    <div className="tbl-step">
      <span>{label}</span>
      <div>
        <button type="button" className="tbl-round small" aria-label={`${label}: less`} onClick={() => onStep(-1)}>
          <Icon name="minus" size={13} />
        </button>
        <b>
          {value}
          {unit && <small> {unit}</small>}
        </b>
        <button type="button" className="tbl-round small" aria-label={`${label}: more`} onClick={() => onStep(1)}>
          <Icon name="plus" size={13} />
        </button>
      </div>
    </div>
  );
}

const Choices = ({ label, value, options, onPick, className = "" }) => (
  <div className={`tbl-opts ${className}`.trim()} role="group" aria-label={label}>
    {options.map(([key, text]) => (
      <button key={String(key)} type="button" aria-pressed={value === key} onClick={() => onPick(key)}>
        {text}
      </button>
    ))}
  </div>
);

// THE DETAILS beside the plan: of what is chosen on it, or of the whole floor (its size, the outdoor area, and how long a table stays lit).
//   coded   the chosen table is saved, so its QR code works; onCard: missing where the codes aren't shown; kit: what each site brings (FloorEditor.jsx)
export default function Inspector({ floor, item, kit, coded, onStep, onType, onShape, onStay, onOut, onOver, onTurn, onCopy, onRemove, onClear, onCard }) {
  if (!item) {
    const { join, off, stay } = floor.rules;
    const out = floor.out?.on ? floor.out : null;
    const share = Math.min(100, (join / (stay ? join * 2 : off)) * 100);
    return (
      <aside className={`${kit.box} tbl-inspect`} aria-label="The floor">
        <h3>{out ? "Indoor area" : `${kit.whose} floor`}</h3>
        <Step label="Width" value={metres(floor.w)} unit="m" onStep={(by) => onStep("w", by)} />
        <Step label="Depth" value={metres(floor.h)} unit="m" onStep={(by) => onStep("h", by)} />
        <h3>Outdoor area</h3>
        <button type="button" className="tbl-switch" role="switch" aria-checked={Boolean(out)} onClick={() => onOut({ on: !out })}>
          Tables outside
          <i />
        </button>
        {out && (
          <>
            <Step label="Outdoor depth" value={metres(out.d)} unit="m" onStep={(by) => onStep("out", by)} />
            <span className="tbl-q">Wall between</span>
            <Choices className="two" label="Wall between" value={out.wall} onPick={(wall) => onOut({ wall })} options={[["low", "Low wall"], ["glass", "Glass"]]} />
          </>
        )}
        <h3>When a table is rated</h3>
        <Step label="Guests averaged together within" value={join} unit="min" onStep={(by) => onStep("join", by)} />
        <span className="tbl-q">After that</span>
        <Choices label="After that" value={stay} onPick={onStay} options={[[false, "Back to neutral"], [true, "Stay until new guests rate"]]} />
        {!stay && <Step label="Neutral again after" value={off} unit="min" onStep={(by) => onStep("off", by)} />}
        <div className="tbl-line" aria-hidden="true">
          <div>
            <i style={{ width: `${share}%` }} />
          </div>
          <p>
            <span>Rated</span>
            {(stay || join < off) && <span style={{ left: `${Math.min(76, share)}%` }}>{join} min</span>}
            <span>{stay ? "New guests" : `${off} min`}</span>
          </p>
        </div>
        {floor.items.length > 0 && (
          <div className="tbl-acts low">
            <button type="button" className={kit.btn} onClick={onClear}>Empty floor</button>
          </div>
        )}
      </aside>
    );
  }

  const place = floor.out?.on && !inWall(item) && (isOut(item) ? ["Outdoor", "Move indoor"] : ["Indoor", "Move outdoor"]);
  const where = place && <span className="tbl-place">{place[0]}</span>;
  const acts = (
    <div className="tbl-acts">
      {place && (
        <button type="button" className={`${kit.btn} wide`} onClick={onOver}>
          {place[1]}
        </button>
      )}
      {item.kind !== "window" && (
        <button type="button" className={`${kit.btn} with-icon`} onClick={onTurn}>
          <Icon name="turn" size={14} />
          Turn
        </button>
      )}
      <button type="button" className={`${kit.btn} with-icon`} onClick={onCopy}>
        <Icon name="copy" size={14} />
        Duplicate
      </button>
      <button type="button" className={`${kit.btn} with-icon bad`} onClick={onRemove}>
        <Icon name="trash" size={14} />
        Delete
      </button>
    </div>
  );
  if (item.kind !== "table") {
    const round = item.kind === "plant" || item.kind === "text";
    return (
      <aside className={`${kit.box} tbl-inspect`} aria-label="Details">
        <h3>{NAMES[item.kind]}</h3>
        {where}
        {(item.kind === "counter" || item.kind === "text") && (
          <label className="tbl-field">
            <span>Word on the floor</span>
            <input maxLength={WORD_MAX} autoComplete="off" dir="auto" value={item.label} onChange={(event) => onType(event.target.value)} />
          </label>
        )}
        {!round && <Step label="Length" value={metres(lengthOf(item))} unit="m" onStep={(by) => onStep("length", by)} />}
        {acts}
      </aside>
    );
  }

  const link = onCard && kit.linkOf(item.code);
  const name = (t) => t.name.trim().toLowerCase();
  const twin = tablesOf(floor).some((t) => t.id !== item.id && name(t) === name(item));
  return (
    <aside className={`${kit.box} tbl-inspect`} aria-label="Details">
      <h3 dir="auto">{titleOf(item)}</h3>
      {where}
      <label className="tbl-field">
        <span>Number or name</span>
        <input maxLength={NAME_MAX} autoComplete="off" dir="auto" value={item.name} onChange={(event) => onType(event.target.value)} />
      </label>
      {twin && <p className="tbl-warn">Another table has this name.</p>}
      <span className="tbl-q">Shape</span>
      <Choices className="three" label="Shape" value={item.shape} onPick={onShape} options={[["round", "Round"], ["square", "Square"], ["long", "Long"]]} />
      <Step label="Seats" value={item.seats} onStep={(by) => onStep("seats", by)} />
      {acts}
      {onCard && <h3>Its QR code</h3>}
      {!onCard ? null : coded ? (
        <div className="tbl-code">
          <kit.QrCode text={link} label={`QR code of ${titleOf(item)}`} />
          <div>
            <small>{link.replace(/^https?:\/\//, "")}</small>
            {kit.copyButton(link)}
            <button type="button" className={`${kit.btn} with-icon`} onClick={onCard}>
              <Icon name="qr" size={14} />
              See it large
            </button>
          </div>
        </div>
      ) : (
        <p className="muted tbl-later">Save your changes to get its code.</p>
      )}
    </aside>
  );
}
