// npm run build:marketing: makes the website in marketing/dist/. The page is also written out as finished HTML, so it
// shows at once and search engines and link previews can read it; the script then only adds the movement and the buttons.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import { ARE_MADE_UP } from "./src/config/results.js";
import { SITE } from "./src/config/site.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const pageFile = path.join(root, "dist/index.html");
const serverDir = path.join(root, "dist-server");

await build({ root });
await build({ root, build: { ssr: "src/server.jsx", outDir: serverDir } });
const { render } = await import(pathToFileURL(path.join(serverDir, "server.js")).href);
rmSync(serverDir, { recursive: true });

const page = readFileSync(pageFile, "utf8");
if (!page.includes("<!--app-->")) throw new Error("marketing/index.html has lost its <!--app--> mark");
writeFileSync(pageFile, page.replace("<!--app-->", () => render()));

const missing = Object.keys(SITE).filter((key) => !SITE[key]);
if (missing.length) console.warn(`\nBefore going live, fill in marketing/src/config/site.js: ${missing.join(", ")}`);
if (ARE_MADE_UP) console.warn("\nBefore going live, put the real percentages in marketing/src/config/results.js: these are made up");
