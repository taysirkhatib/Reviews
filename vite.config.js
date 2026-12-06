import { defineConfig, loadEnv } from "vite";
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

// "https://host" of a web address, or null if it isn't one.
function originOf(url) {
  try {
    const { protocol, origin } = new URL(url);
    return protocol === "https:" || protocol === "http:" ? origin : null;
  } catch {
    return null;
  }
}

// SECURITY POLICY: the browser may only load what the site needs: its own files, the web fonts
// (BRAND.fonts) and the company's Supabase project (VITE_SUPABASE_URL: data and live updates). An injected
// script, or a page trying to send data anywhere else, is refused.
function securityPolicy(supabaseUrl) {
  const supabase = originOf(supabaseUrl);
  const fonts = originOf(BRAND.fonts);
  const fontFiles = fonts === "https://fonts.googleapis.com" ? "https://fonts.gstatic.com" : fonts;
  const list = (...items) => items.filter(Boolean).join(" ");
  return [
    "default-src 'self'",
    "script-src 'self'",
    `style-src ${list("'self'", "'unsafe-inline'", fonts)}`,
    `font-src ${list("'self'", "data:", fontFiles)}`,
    "img-src 'self' data: blob:",
    `connect-src ${list("'self'", supabase, supabase?.replace(/^http/, "ws"))}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

// Puts the security policy into the built site (not while developing: Vite's live reload needs more):
//  - index.html gets it as <meta> tags, which work on any host;
//  - dist/_headers sends it as real headers on hosts that read that file (Netlify, Cloudflare Pages), with
//    what <meta> tags can't do: no other website may show the site inside a frame (clickjacking), and no
//    file is guessed as another type. Other hosts: see "Security" in README.md.
function securityHeaders(supabaseUrl) {
  const policy = securityPolicy(supabaseUrl);
  const meta =
    `<meta http-equiv="Content-Security-Policy" content="${policy.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" />\n    ` +
    `<meta name="referrer" content="no-referrer" />`;
  const headers = [
    "/*",
    `  Content-Security-Policy: ${policy}; frame-ancestors 'none'`,
    "  X-Frame-Options: DENY",
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: no-referrer",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "",
  ].join("\n");
  return {
    name: "security-headers",
    apply: "build",
    // right after <meta charset>, so the policy covers everything the page loads
    transformIndexHtml: (html) => html.replace(/<meta charset[^>]*>/i, (charset) => `${charset}\n    ${meta}`),
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "_headers", source: headers });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
    plugins: [brandHtml(), securityHeaders(env.VITE_SUPABASE_URL), react()],
    base: "./", // works on any static host, in any sub-folder
  };
});
