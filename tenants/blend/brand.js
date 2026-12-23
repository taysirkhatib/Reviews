// BRAND: the shop's header, tab and names (this folder is the shop's look: see tenants/README.md).
//
// Used by the shared header (AppBar) on the rating page, the owner login, the dashboard and the loading
// screen; by the browser tab title, favicon and fonts in index.html (filled in by vite.config.js at build
// time); and by the CSV / PDF exports.
//
// Plain data only, no imports: vite.config.js reads this file too.
//
// Asset paths are relative to this folder's public/ folder: put the logo there and write "logo.svg" here.
export const BRAND = {
  // Short lowercase id, letters / digits / dashes ("" = the shop's address name). Used for the export file
  // names (blend-reviews.csv) and to name what the browser remembers on each phone (its rate-limit history,
  // the dashboard theme). Changing it on a live site only makes phones forget that; the database spam limits
  // still apply.
  id: "blend",

  // The big word in the header, the PDF report and the logo's alt text ("" = the shop's name in super admin).
  name: "BLEND",
  // Small mark after the name ("®", "™"), or "" for none.
  mark: "®",
  // The small line under the name (the .brand-sub text), or "" for none.
  subtitle: "BY FERAS NAFFAA",

  // Optional logo image that replaces the name in the header and the PDF report (the subtitle still shows),
  // e.g. "logo.svg". null = show the name as text.
  logo: null,
  // Browser tab icon.
  favicon: "favicon.png",

  // Browser tab title.
  title: "Blend Drive-Thru Coffee | Rate your experience",

  // Web fonts to load (a Google Fonts css2 link), or "" to use only fonts already on the device.
  // The font families themselves are chosen in palette.css (--font-body, --font-brand, --font-script, --font-arabic).
  fonts:
    "https://fonts.googleapis.com/css2?family=Allura&family=Montserrat:wght@300;400;500;600;700;800&family=Courier+Prime:wght@700&family=Cairo:wght@400;500;600;700;800&display=swap",

  // The small tap target in the divider under the form (tap it twice to open the owner login):
  // "bean" (coffee bean), "dot" or "star".
  divider: "bean",
  // The animated badge on the thank-you screen: "latte" (a cup with a heart) or "heart".
  thanksIcon: "latte",
};
