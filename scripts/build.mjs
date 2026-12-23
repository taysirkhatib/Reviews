// npm run build [folder …]: builds every shop folder in tenants/ into dist/<folder>/ (the _template one included:
// it serves the shops that have no folder yet) and the super admin site into dist/admin/; or only those named
// ("admin" = the super admin). Hosting rule in tenants/README.md.
import { readdirSync, rmSync } from "node:fs";
import { build } from "vite";

const folders = [...readdirSync("tenants", { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name), "admin"];
const asked = process.argv.slice(2);
const unknown = asked.filter((name) => !folders.includes(name));
if (unknown.length) throw new Error(`No folder tenants/${unknown.join(", tenants/")}`);
if (!asked.length) rmSync("dist", { recursive: true, force: true }); // no folder left over from a removed shop

for (const name of asked.length ? asked : folders) {
  process.env.VITE_SHOP = name === "_template" || name === "admin" ? "" : name; // over .env: vite.config.js picks the folder
  await build(name === "admin" ? { mode: "superadmin" } : {});
}
