import { siteRoot } from "./routes";

// The URL of a file in the shop's public/ folder (e.g. "logo.svg"), correct in dev and in any hosting sub-folder. A full
// address (a logo uploaded in super admin, or a small picture kept in the code) stays as it is.
export const publicUrl = (path) => (/^(https?|data):/.test(path) ? path : siteRoot() + String(path).replace(/^\/+/, ""));

// The same as a full https://… address, for pages that are not this site (the PDF report tab).
export const absolutePublicUrl = (path) => new URL(publicUrl(path), window.location.href).href;
