import { saveFile } from "../core/files";
import { drawQr } from "../core/qrCard";
import { zip } from "../core/zip";
import { titleOf } from "./floor";

// THE TABLES' QR CODES AS PICTURES: only the code, named after its table ("Table 5.png"). Used by the shop's dashboard and super
// admin (a shop > Tables).

// a second table with the same name gets "(2)"
function fileNames(tables) {
  const times = new Map();
  return tables.map((table) => {
    const name = titleOf(table).replace(/[\\/:*?"<>|]/g, "-");
    const n = (times.get(name.toLowerCase()) || 0) + 1;
    times.set(name.toLowerCase(), n);
    return n > 1 ? `${name} (${n}).png` : `${name}.png`;
  });
}

// One table: its picture. More: a ZIP file with a picture for each. linkOf(table): the address in its code
export async function saveTableCodes(tables, linkOf, zipName) {
  const names = fileNames(tables);
  if (tables.length === 1) return saveFile(names[0], await drawQr(linkOf(tables[0])));
  const files = [];
  for (const [i, table] of tables.entries()) {
    files.push([names[i], new Uint8Array(await (await drawQr(linkOf(table))).arrayBuffer())]);
  }
  saveFile(zipName, zip(files));
}
