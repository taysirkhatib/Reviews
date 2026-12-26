import { NAME_MAX, WORD_MAX, tablesOf, titleOf } from "../../../../floor/floor";
import Icon from "../../../../ui/Icon";
import CopyButton from "../../../shell/CopyButton";
import QrCode from "../../../shell/QrCode";
import { shortLink, tableLink } from "../../../shell/links";
import { lengthOf } from "./floorEdit";

const metres = (cm) => (cm / 100).toFixed(1);
const NAMES = { wall: "WALL", counter: "COUNTER", sofa: "SOFA", door: "DOOR", window: "WINDOW", plant: "PLANT", text: "LABEL" };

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

// THE DETAILS beside the plan: of what is chosen on it, or of the whole floor (its size, and how long a table stays lit).
//   coded   the chosen table is saved, so its QR code works
export default function Inspector({ floor, item, branch, coded, onStep, onType, onShape, onStay, onTurn, onCopy, onRemove, onClear, onCard }) {
  if (!item) {
    const { join, off, stay } = floor.rules;
    const share = Math.min(100, (join / (stay ? join * 2 : off)) * 100);
    return (
      <aside className="panel tbl-inspect" aria-label="Your floor">
        <h3>YOUR FLOOR</h3>
        <Step label="Width" value={metres(floor.w)} unit="m" onStep={(by) => onStep("w", by)} />
        <Step label="Depth" value={metres(floor.h)} unit="m" onStep={(by) => onStep("h", by)} />
        <h3>WHEN A TABLE IS RATED</h3>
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
            <button type="button" className="tbtn" onClick={onClear}>EMPTY FLOOR</button>
          </div>
        )}
      </aside>
    );
  }

  const acts = (
    <div className="tbl-acts">
      {item.kind !== "window" && (
        <button type="button" className="tbtn with-icon" onClick={onTurn}>
          <Icon name="turn" size={14} />
          TURN
        </button>
      )}
      <button type="button" className="tbtn with-icon" onClick={onCopy}>
        <Icon name="copy" size={14} />
        DUPLICATE
      </button>
      <button type="button" className="tbtn with-icon bad" onClick={onRemove}>
        <Icon name="trash" size={14} />
        DELETE
      </button>
    </div>
  );
  if (item.kind !== "table") {
    const round = item.kind === "plant" || item.kind === "text";
    return (
      <aside className="panel tbl-inspect" aria-label="Details">
        <h3>{NAMES[item.kind]}</h3>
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

  const link = tableLink(branch, item.code);
  const name = (t) => t.name.trim().toLowerCase();
  const twin = tablesOf(floor).some((t) => t.id !== item.id && name(t) === name(item));
  return (
    <aside className="panel tbl-inspect" aria-label="Details">
      <h3 dir="auto">{titleOf(item).toUpperCase()}</h3>
      <label className="tbl-field">
        <span>Number or name</span>
        <input maxLength={NAME_MAX} autoComplete="off" dir="auto" value={item.name} onChange={(event) => onType(event.target.value)} />
      </label>
      {twin && <p className="tbl-warn">Another table has this name.</p>}
      <span className="tbl-q">Shape</span>
      <Choices className="three" label="Shape" value={item.shape} onPick={onShape} options={[["round", "Round"], ["square", "Square"], ["long", "Long"]]} />
      <Step label="Seats" value={item.seats} onStep={(by) => onStep("seats", by)} />
      {acts}
      <h3>ITS QR CODE</h3>
      {coded ? (
        <div className="tbl-code">
          <QrCode text={link} label={`QR code of ${titleOf(item)}`} />
          <div>
            <small>{shortLink(link)}</small>
            <CopyButton text={link} label="COPY LINK" />
            <button type="button" className="tbtn with-icon" onClick={onCard}>
              <Icon name="qr" size={14} />
              SEE CARD
            </button>
          </div>
        </div>
      ) : (
        <p className="muted tbl-later">Save your changes to get its code.</p>
      )}
    </aside>
  );
}
