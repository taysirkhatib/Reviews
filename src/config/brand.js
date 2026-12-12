// BRAND: who this deployment is for. Edit this file (with questions.js and palette.css) for each company.
//
// Used by the shared header (AppBar) on the rating page, the owner login, the dashboard and the loading
// screen; by the browser tab title, favicon and fonts in index.html (filled in by vite.config.js at build
// time); and by the CSV / PDF exports.
//
// Plain data only, no imports: vite.config.js reads this file too.
//
// Asset paths are relative to the public/ folder: put each company's files in public/brands/<id>/ and write
// "brands/<id>/logo.svg" here.
export const BRAND = {
  // Short lowercase id, letters / digits / dashes. Used for the export file names (blend-reviews.csv) and
  // to name what the browser remembers on each phone (its rate-limit history, the dashboard theme).
  // Changing it on a live site only makes phones forget that; the database spam limits still apply.
  id: "blend",

  // The big word in the header, the PDF report and the logo's alt text.
  name: "BLEND",
  // Small mark after the name ("®", "™"), or "" for none.
  mark: "®",
  // The small line under the name (the .brand-sub text), or "" for none.
  subtitle: "DRIVE-THRU COFFEE",

  // Optional logo image that replaces the name in the header and the PDF report (the subtitle still shows),
  // e.g. "brands/acme/logo.svg". null = show the name as text.
  logo: null,
  // Browser tab icon.
  favicon: "brands/blend/favicon.png",

  // Browser tab title.
  title: "Blend Drive-Thru Coffee | Rate your experience",

  // Web fonts to load (a Google Fonts css2 link), or "" to use only fonts already on the device.
  // The font families themselves are chosen in palette.css (--font-body, --font-brand, --font-script).
  fonts:
    "https://fonts.googleapis.com/css2?family=Allura&family=Montserrat:wght@300;400;500;600;700;800&family=Courier+Prime:wght@700&display=swap",

  // The small tap target in the divider under the form (tap it twice to open the owner login):
  // "bean" (coffee bean), "dot" or "star".
  divider: "bean",
  // The animated badge on the thank-you screen: "latte" (a cup with a heart) or "heart".
  thanksIcon: "latte",

  // The example inside "What was your order?" (under a low rating's "What was wrong?" dropdown).
  orderExample: "e.g. Iced latte, large",
};
