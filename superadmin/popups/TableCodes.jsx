import { saveFile } from "../../src/core/files";
import { zip } from "../../src/core/zip";
import { titleOf } from "../../src/floor/floor";
import { ERRORS } from "../lib/errors";
import { tableLinkOf } from "../lib/shops";
import { openPopup, Popup } from "../ui/Popup";
import WorkButton from "../ui/WorkButton";
import { Code, drawCode } from "./parts";

// THE QR CODES OF A BRANCH'S TABLES, with the same cards to print as in the shop's own dashboard (its QrCards.jsx)
const cardOf = (branch, table) => ({ branchName: titleOf(table), kind: branch.name.toUpperCase() });
const fileOf = (table) => `${titleOf(table).replace(/[\\/:*?"<>|]/g, "-")} (${table.code}).png`;

export const TableCodes = ({ shop, branch, tables }) => (
  <div className="qrs many">
    {tables.map((table) => (
      <Code key={table.code} shop={shop} link={tableLinkOf(shop, branch, table.code)} name={titleOf(table)} card={{ ...cardOf(branch, table), fileName: fileOf(table) }} />
    ))}
  </div>
);

// every card of the branch in one ZIP file
export function DownloadAll({ shop, branch, tables, kind = "line small" }) {
  const work = async () => {
    try {
      const files = [];
      for (const table of tables) {
        const card = await drawCode(shop, { link: tableLinkOf(shop, branch, table.code), ...cardOf(branch, table) });
        files.push([fileOf(table), new Uint8Array(await card.arrayBuffer())]);
      }
      saveFile(`QR codes ${shop.slug} ${branch.code}.zip`, zip(files));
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
