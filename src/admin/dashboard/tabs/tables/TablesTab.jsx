import { useCallback, useEffect, useRef, useState } from "react";
import { DASHBOARD as ERRORS, isMissingSetup } from "../../../../errors";
import { newFloor, tablesOf } from "../../../../floor/floor";
import { useToast } from "../../../shell/Toast";
import EditTables from "./EditTables";
import LiveFloor from "./LiveFloor";
import QrCards from "./QrCards";
import useLiveTables, { useFloor } from "./useLiveTables";
import "./Tables.css";

// TABLES: the shop's floor, live. A table lights up in the mood of its guests the moment they rate, and goes neutral again after
// a few minutes; QR CODES has the code of every table, and EDIT TABLES turns the floor into a drawing board (owners, and a branch's manager for their own branch).
//   branch   the branch shown { id, code, name }; design: how it is drawn, chosen in super admin (core/tables.js)
//   theme    "dark" | "light"; day: today; slot: the place for this tab's buttons in the page's header
//   guard    a ref the dashboard asks before leaving: guard.current = () => true to stay (something isn't saved)
export default function TablesTab({ branch, design, theme, day, slot, guard }) {
  const [editing, setEditing] = useState(false);
  const [codes, setCodes] = useState(false); // the QR codes are open
  const [toast, notify] = useToast();
  const saved = useFloor(branch.id);
  const live = useLiveTables(branch.id, day);
  const floor = saved.previous ? null : saved.data;
  const failed = saved.error || (!live.ready && live.query.error);
  const close = useCallback(() => setEditing(false), []);
  const closeCodes = useCallback(() => setCodes(false), []);

  const root = useRef(null);
  useEffect(() => {
    if (editing) root.current?.scrollIntoView({ block: "nearest" });
  }, [editing]);

  let body;
  // (first: a dashboard left open over midnight, or a lost connection, never takes an unsaved floor away)
  if (editing && floor) {
    body = <EditTables branch={branch} start={{ floor: floor.floor || newFloor(), at: floor.at }} theme={theme} slot={slot} guard={guard} notify={notify} onClose={close} />;
  } else if (failed && !(floor && live.ready)) {
    const again = () => {
      saved.reload();
      live.query.reload();
    };
    body = (
      <div className="load-failed">
        <p className="msg">{isMissingSetup(failed) ? ERRORS.tablesNotReady : ERRORS.tablesFailed}</p>
        {!isMissingSetup(failed) && (
          <div className="tools">
            <button type="button" className="tbtn" onClick={again}>TRY AGAIN</button>
          </div>
        )}
      </div>
    );
  } else if (!floor || !live.ready) {
    body = <span className="sk tbl-sk" role="status" aria-label="Loading" />;
  } else {
    body = <LiveFloor floor={floor.floor} live={live} design={design} theme={theme} slot={slot} onEdit={() => setEditing(true)} onCodes={() => setCodes(true)} />;
  }
  return (
    <div ref={root} className="tbl-moods" data-side={theme}>
      {body}
      {codes && floor?.floor && <QrCards tables={tablesOf(floor.floor)} branch={branch} notify={notify} onClose={closeCodes} />}
      {toast}
    </div>
  );
}
