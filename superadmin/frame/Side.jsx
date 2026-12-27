import { Fragment } from "react";
import { useCustomers } from "../lib/data";
import { can, useMe } from "../lib/me";
import { useRoute } from "../lib/route";
import { MENU } from "../lib/sections";
import { leave } from "../lib/session";
import { isKept, stateOf } from "../lib/shops";
import { num } from "../lib/text";
import Icon, { LogoR } from "../ui/Icon";
import { Face } from "../ui/Parts";
import { tipOn } from "../ui/Tip";
import { turnNight } from "./night";

// THE MENU: one for the whole site. Shops are opened from the Shops page; inside one it is only icons (no onFold), beside the
// shop's own panel.
export default function Side({ shops, folded, onFold }) {
  const me = useMe();
  const { page } = useRoute();
  const here = page === "shop" || page === "new" ? "shops" : page;
  const customers = useCustomers({}, "-last", 0, 0, can("see")).data;
  const late = shops?.filter((shop) => stateOf(shop) === "late").length;
  const counts = {
    shops: shops && num(shops.filter(isKept).length),
    customers: customers && num(customers.counts.all),
    billing: late > 0 && <em aria-label={`${late} late`}>{late} late</em>,
  };
  const tip = (text) => (folded ? tipOn(text, true) : {});

  return (
    <aside id="side" aria-label="Menu">
      <div className="side-top">
        <a className="logo" href="#/" aria-label="Rately super admin, overview">
          <i>
            <LogoR size={22} />
          </i>
          <span>
            <b>Rately</b>
            <small>Super admin</small>
          </span>
        </a>
        {onFold && (
          <button type="button" className="ib" aria-label={folded ? "Open the menu" : "Fold the menu"} aria-expanded={!folded} onClick={onFold}>
            <Icon name="fold" size={19} />
          </button>
        )}
      </div>
      <nav aria-label="Super admin">
        {MENU.map(([group, rows]) => {
          const seen = rows.filter(([, , , need]) => can(need));
          return (
            seen.length > 0 && (
              <Fragment key={group}>
                <h2>{group}</h2>
                {seen.map(([id, name, icon]) => (
                  <a key={id} href={`#/${id}`} aria-current={here === id ? "page" : undefined} {...tip(name)}>
                    <Icon name={icon} size={19} />
                    <span>{name}</span>
                    {counts[id] && <small>{counts[id]}</small>}
                  </a>
                ))}
              </Fragment>
            )
          );
        })}
      </nav>
      <button type="button" className="phone-only" onClick={turnNight}>
        <Icon name="moon" size={19} />
        <span>Night colours</span>
      </button>
      <div className="me">
        <a href="#/account" aria-current={page === "account" ? "page" : undefined} {...tip("Your account")}>
          <Face name={me.name} />
          <span>
            <b>{me.name}</b>
            <small>Your account</small>
          </span>
        </a>
        <button type="button" className="ib" aria-label="Sign out" {...tipOn("Sign out", folded)} onClick={() => leave()}>
          <Icon name="logout" size={18} />
        </button>
      </div>
    </aside>
  );
}
