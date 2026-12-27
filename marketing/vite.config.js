import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { SITE } from "./src/config/site.js";

// SECURITY POLICY: the browser may only load the site's own files and the web fonts, and send only to the
// function that takes the demo requests. An injected script, or a page trying to send data anywhere else, is refused.
const POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self' data:",
  `connect-src 'self' ${SITE.demoForm && new URL(SITE.demoForm).origin}`.trim(),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

// The built page carries the policy itself, which works on any host. dist/_headers adds what a page can't say about
// itself, for hosts that read that file; on nginx, use the same headers as the shops' sites.
const HEADERS = `/*
  Content-Security-Policy: ${POLICY}; frame-ancestors 'none'
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
`;

const securityHeaders = {
  name: "security-headers",
  apply: "build",
  transformIndexHtml: (html) =>
    html.replace(/<meta charset[^>]*>/i, (charset) => `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${POLICY}" />`),
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "_headers", source: HEADERS });
  },
};

export default defineConfig({
  plugins: [react(), securityHeaders],
  cacheDir: "../node_modules/.vite-marketing", // its own, so both sites can be worked on at the same time
});
