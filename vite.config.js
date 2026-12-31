import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const ROOT = path.dirname(fileURLToPath(import.meta.url));

// THE SHOP FOLDER this build is for (tenants/README.md): tenants/<VITE_SHOP>, or tenants/_template for a shop that
// has no folder yet. VITE_SHOP comes from .env, or from `npm run build`, which builds every folder in turn.
function tenantDir(slug) {
  const dir = path.join(ROOT, "tenants", String(slug || ""));
  return /^[a-z0-9-]+$/.test(slug || "") && existsSync(dir) ? dir : path.join(ROOT, "tenants", "_template");
}

// Stops the build on what the shared database can't take (question keys are its columns, order types its check)
// or a missing favicon, so a mistake in a shop's files never reaches its customers.
async function checkTenant(dir, BRAND) {
  const load = (file) => import(pathToFileURL(`${dir}/${file}`).href);
  const [{ QUESTIONS }, { ORDER_TYPES }] = await Promise.all([load("questions.js"), load("orderTypes.js")]);
  const keys = QUESTIONS.map((question) => question.key);
  const problems = [
    ...keys
      .filter((key, i) => !["speed", "staff", "coffee"].includes(key) || keys.indexOf(key) !== i)
      .map((key) => `question key "${key}" isn't speed, staff or coffee, or is used twice`),
    ...ORDER_TYPES.filter((type) => !["inhouse", "takeaway"].includes(type.key)).map(
      (type) => `order type "${type.key}" isn't inhouse or takeaway`,
    ),
    ...(existsSync(`${dir}/public/${BRAND.favicon}`) ? [] : [`no public/${BRAND.favicon} (BRAND.favicon)`]),
  ];
  if (problems.length) throw new Error(`${dir}: ${problems.join("; ")}`);
}

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Fills the %BRAND_…% placeholders in index.html from the shop's brand.js: the tab title, the favicon
// (a file in its public/ folder) and the web-font link. Runs before Vite's own HTML handling, so the favicon path
// is made relative like any other public file.
function brandHtml(BRAND) {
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
// (BRAND.fonts) and the company's Supabase project (VITE_SUPABASE_URL: data, live updates and the shops' logos),
// and what BRAND.connect adds. An injected script, or a page trying to send data anywhere else, is refused.
function securityPolicy(supabaseUrl, BRAND) {
  const supabase = originOf(supabaseUrl);
  const fonts = originOf(BRAND.fonts);
  const fontFiles = fonts === "https://fonts.googleapis.com" ? "https://fonts.gstatic.com" : fonts;
  const list = (...items) => items.filter(Boolean).join(" ");
  return [
    "default-src 'self'",
    "script-src 'self'",
    `style-src ${list("'self'", "'unsafe-inline'", fonts)}`,
    `font-src ${list("'self'", "data:", fontFiles)}`,
    `img-src ${list("'self'", "data:", "blob:", supabase)}`,
    `connect-src ${list("'self'", supabase, supabase?.replace(/^http/, "ws"), BRAND.connect)}`,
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
function securityHeaders(supabaseUrl, BRAND) {
  const policy = securityPolicy(supabaseUrl, BRAND);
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

// THE REVIEWS PAGE IN GOOGLE: index.html says "noindex" (rating page, sign-in, dashboard). Google takes no notice of what comes
// after "#", so the reviews page has an address of its own, /reviews/ (src/core/routes.js): the same page without that line.
function reviewsHtml() {
  return {
    name: "reviews-html",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const source = String(bundle["index.html"].source)
        .replace(/\s*<!-- kept out of Google.*?-->\s*<meta name="robots"[^>]*>/s, "")
        .replace(/(src|href)="\.\//g, '$1="../'); // one folder deeper
      if (/noindex/.test(source)) this.error("reviews/index.html still says noindex");
      this.emitFile({ type: "asset", fileName: "reviews/index.html", source });
    },
  };
}

// THE SUPER ADMIN SITE (admin.rately.com): `vite --mode superadmin` (npm run dev:admin), built from superadmin/
// into dist/admin/. Rately's own look; the other fonts are the ones a shop's name can have (src/core/look.js) and those
// of the folders' scenes (SCENE in figures.js), for the previews. It reads the shops' files in tenants/ itself (superadmin/lib/start.js); "@shop" is only what a new shop has.
const SUPERADMIN = {
  title: "Rately super admin",
  favicon: "favicon.svg",
  fonts:
    "https://fonts.googleapis.com/css2?family=Allura&family=Cairo:wght@400;600&family=Courier+Prime:wght@700&family=Montserrat:wght@400;500;600;700" +
    "&family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@600;700" +
    "&family=Figtree:wght@500;600;700&family=Style+Script" + // (the rest: the letters of the shops' own designs)
    "&family=Yesteryear&family=Sacramento&family=Abril+Fatface&family=Albert+Sans:wght@500;600;700&family=Outfit:wght@500;600;700" +
    "&family=Allison&family=Jost:wght@500;600;700&family=Anton&family=Poppins:wght@500;600;700;800" +
    "&family=Cormorant+Garamond:ital,wght@1,600&display=swap",
};

export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, ROOT, "VITE_");
  if (mode === "superadmin") {
    // (System health asks the shops' own addresses whether they answer)
    const site = { ...SUPERADMIN, connect: `https://*.${env.VITE_ROOT_DOMAIN || "rately.com"}` };
    return {
      root: path.join(ROOT, "superadmin"),
      envDir: ROOT,
      cacheDir: path.join(ROOT, "node_modules", ".vite-admin"), // its own, so every site can be worked on at the same time
      publicDir: path.join(ROOT, "tenants", "_template", "public"), // the Rately star favicon
      plugins: [brandHtml(site), securityHeaders(env.VITE_SUPABASE_URL, site), react()],
      resolve: { alias: { "@shop": path.join(ROOT, "tenants", "_template") } },
      // (one file for the whole site: only a few admins open it, and every page is there at once)
      build: { outDir: path.join(ROOT, "dist", "admin"), emptyOutDir: true, chunkSizeWarningLimit: 800 },
      base: "./",
    };
  }
  const dir = tenantDir(env.VITE_SHOP);
  const { BRAND } = await import(pathToFileURL(`${dir}/brand.js`).href);
  await checkTenant(dir, BRAND);
  return {
    plugins: [brandHtml(BRAND), securityHeaders(env.VITE_SUPABASE_URL, BRAND), react(), reviewsHtml()],
    resolve: { alias: { "@shop": dir } },
    define: { "import.meta.env.OWN_FOLDER": path.basename(dir) !== "_template" }, // (src/core/siteLook.js)
    publicDir: `${dir}/public`,
    build: { outDir: `dist/${path.basename(dir)}` }, // one folder per shop (scripts/build.mjs builds them all)
    base: "./", // works on any static host, in any sub-folder
  };
});
