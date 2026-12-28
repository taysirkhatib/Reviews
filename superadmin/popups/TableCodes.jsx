import { titleOf } from "../../src/floor/floor";
import { saveTableCodes } from "../../src/floor/tableCodes";
import { ERRORS } from "../lib/errors";
import { tableLinkOf } from "../lib/shops";
import { openPopup, Popup } from "../ui/Popup";
import WorkButton from "../ui/WorkButton";
import { Code } from "./parts";

// THE QR CODES OF A BRANCH'S TABLES, as pictures of the code alone (src/floor/tableCodes.js), like in the shop's own dashboard
const save = (shop, branch, tables) => saveTableCodes(tables, (table) => tableLinkOf(shop, branch, table.code), `QR codes ${shop.slug} ${branch.code}.zip`);

export const TableCodes = ({ shop, branch, tables }) => (
  <div className={tables.length > 1 ? "qrs many" : "qrs"}>
    {tables.map((table) => (
      <Code key={table.code} link={tableLinkOf(shop, branch, table.code)} name={titleOf(table)} download={() => save(shop, branch, [table])} />
    ))}
  </div>
);

// every code of the branch in one ZIP file
export function DownloadAll({ shop, branch, tables, kind = "line small" }) {
  const work = async () => {
    try {
      await save(shop, branch, tables);
      return "";
    } catch {
      return ERRORS.unknown;
    }
  };
  return (
    <WorkButton kind={kind} icon="download" work={work}>
      Download all
    </WorkButton>
  );
}

export const openTableCodes = (shop, branch, tables) =>
  openPopup(
    <Popup title={tables.length > 1 ? `QR codes: ${branch.name}` : titleOf(tables[0])} no="Close" buttons={tables.length > 1 && <DownloadAll shop={shop} branch={branch} tables={tables} kind="" />}>
      <TableCodes shop={shop} branch={branch} tables={tables} />
    </Popup>
  );
