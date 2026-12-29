import { createContext, useContext } from "react";
import { BRAND } from "../core/brand";
import { langOf, nameProps } from "../core/look";
import { publicUrl } from "../core/publicUrl";
import Icon from "./Icon";

// The folder's logo as it stands on the customer pages: { src, style } (SCENE.logo in tenants/<shop>/figures.js), or nothing
export const PageLogo = createContext(null);

// APP BAR: the company header (logo or name + subtitle) on every screen. Set it up in tenants/<shop>/brand.js.
// branch: a branch name to show under it (a branch's rating page or dashboard); "" keeps its space empty
// while the name loads; leave it out for no branch line at all.
export default function AppBar({ branch }) {
  const own = useContext(PageLogo);
  return (
    <header className="appbar">
      {BRAND.logo ? (
        <img className="brand-logo" src={own?.src || publicUrl(BRAND.logo)} style={own?.style} alt={BRAND.name} />
      ) : (
        <div className="brand" {...nameProps(BRAND.name)}>
          {BRAND.name}
          {BRAND.mark && <sup>{BRAND.mark}</sup>}
        </div>
      )}
      {BRAND.subtitle && (
        <div className="brand-sub" lang={langOf(BRAND.subtitle)}>
          {BRAND.subtitle}
        </div>
      )}
      {branch !== undefined && (
        <div className={branch ? "brand-branch" : "brand-branch pending"} aria-hidden={!branch} lang={langOf(branch)}>
          <Icon name="pin" size={12} />
          <span>{branch || "\u00a0"}</span>
        </div>
      )}
    </header>
  );
}
