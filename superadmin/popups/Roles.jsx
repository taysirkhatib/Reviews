import { openPopup, Popup } from "../ui/Popup";
import Icon from "../ui/Icon";
import Table from "../ui/Table";

// WHAT EACH ROLE CAN DO: a tick, "No", or a few words. rows: [[what, one cell a role], …]
const cell = (can) =>
  can === true ? (
    <span className="good">
      <Icon name="check" size={17} />
      <span className="sr">Yes</span>
    </span>
  ) : can === false ? (
    <span className="soft">No</span>
  ) : (
    can
  );

export const openRoles = (names, rows) =>
  openPopup(
    <Popup title="What each role can do" no="Close">
      <Table className="tight can" columns={[["What"], ...names.map((name) => [name])]} rows={rows.map(([what, ...cells]) => ({ key: what, cells: [<b key="b">{what}</b>, ...cells.map(cell)] }))} />
    </Popup>
  );
