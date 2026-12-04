import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { BRAND } from "./src/config/brand.js";

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Fills the %BRAND_…% placeholders in index.html from src/config/brand.js: the tab title, the favicon
// (a file in public/) and the web-font link. Runs before Vite's own HTML handling, so the favicon path
// is made relative like any other public file.
function brandHtml() {
  const values = {
    TITLE: escapeHtml(BRAND.title),
    FAVICON: escapeHtml("/" + String(BRAND.favicon).replace(/^\/+/, "")),
    FONTS: BRAND.fonts ? `<link href="${escapeHtml(BRAND.fonts)}" rel="stylesheet" />` : "",
  };
  return {
    name: "brand-html",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => html.replace(/%BRAND_([A-Z]+)%/g, (match, key) => values[key] ?? match),
    },
  };
}

export default defineConfig({
  plugins: [brandHtml(), react()],
  base: "./", // works on any static host, in any sub-folder
});
