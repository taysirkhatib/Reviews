import { defineConfig } from "vite";

// SECURITY POLICY: the browser may only load the site's own files and the web fonts. The page sends nothing: its form
// opens WhatsApp with the message written.
const POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

// The built page carries the policy itself, which works on any host. dist/_headers adds what a page can't say about
// itself, for hosts that read that file (Netlify, Cloudflare Pages).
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
  plugins: [securityHeaders],
  cacheDir: "../node_modules/.vite-ateradev", // its own, so every site can be worked on at the same time
  base: "./", // works on any domain, in any folder
});
