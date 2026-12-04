import { BRAND } from "../../config/brand";
import { publicUrl } from "../lib/publicUrl";

// APP BAR: the company header (logo or name + subtitle) on every screen. Set it up in config/brand.js.
export default function AppBar() {
  return (
    <header className="appbar">
      {BRAND.logo ? (
        <img className="brand-logo" src={publicUrl(BRAND.logo)} alt={BRAND.name} />
      ) : (
        <div className="brand">
          {BRAND.name}
          {BRAND.mark && <sup>{BRAND.mark}</sup>}
        </div>
      )}
      {BRAND.subtitle && <div className="brand-sub">{BRAND.subtitle}</div>}
    </header>
  );
}
