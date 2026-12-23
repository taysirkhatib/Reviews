// Each shop folder's brand and colours, taken in when this site is built (tenants/README.md).
const BRANDS = import.meta.glob("../../tenants/*/brand.js", { eager: true, import: "BRAND" });
const PALETTES = import.meta.glob("../../tenants/*/palette.css", { eager: true, query: "?raw", import: "default" });
export const folderOf = (slug) => (BRANDS[`../../tenants/${slug}/brand.js`] ? slug : "_template");
const colour = (css, name) => css.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
const SWATCHES = [
  ["accent", "Accent"],
  ["accent-soft", "Stars and icons"],
  ["bg", "Background"],
  ["text", "Text"],
  ["muted", "Muted text"],
];

// A SHOP'S LOOK: a small preview of its rating page in its own colours, from its folder (tenants/<slug>/), or the
// neutral Rately template until it has one.
export default function Look({ shop }) {
  const folder = folderOf(shop.slug);
  const brand = BRANDS[`../../tenants/${folder}/brand.js`];
  const css = PALETTES[`../../tenants/${folder}/palette.css`] || "";
  const value = (name) => colour(css, name);
  return (
    <section className="card" aria-labelledby="lk-h">
      <div className="card-head">
        <h2 id="lk-h">Look</h2>
        <code>tenants/{folder}/</code>
      </div>
      <div className="look" style={{ background: value("bg"), color: value("text") }}>
        <span className="look-name">
          {brand.name || shop.name}
          {brand.mark && <sup>{brand.mark}</sup>}
        </span>
        {brand.subtitle && <small>{brand.subtitle}</small>}
        <span style={{ color: value("accent-soft") }} aria-hidden="true">
          ★★★★★
        </span>
        <span className="look-button" style={{ background: value("button-bottom"), color: value("button-text") }}>
          SEND MY RATING
        </span>
      </div>
      <div className="swatches" aria-label="Colours">
        {SWATCHES.map(([name, label]) => (
          <span key={name} title={`${label} ${value(name)}`} style={{ background: value(name) }} />
        ))}
      </div>
      {folder === "_template" && (
        <p className="muted">
          No folder of its own yet, so it shows the Rately template. To give it its look: <code>npm run new-shop {shop.slug}</code>,
          then edit the files and build.
        </p>
      )}
    </section>
  );
}
