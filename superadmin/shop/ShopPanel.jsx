import { useMemo, useState } from "react";
import { useShop } from "../lib/data";
import { shopHref } from "../lib/route";
import { panelFor } from "../lib/sections";
import { hostOf, lateText, rating, stateOf } from "../lib/shops";
import { readSettings } from "../lib/start";
import { num } from "../lib/text";
import Icon from "../ui/Icon";
import { IconButton, Mark, ShopLogo } from "../ui/Parts";
import { copy } from "../ui/Qr";

// THE PANEL OF ONE SHOP: who it is, and every part of it (lib/sections.js) with how it stands. On a phone it is one row over
// the page, which opens the list
export default function ShopPanel({ shop, section }) {
  const [open, setOpen] = useState(false);
  const { data } = useShop(shop);
  const asked = useMemo(() => data && readSettings(shop.slug, data.settings).questions.length, [data, shop.slug]);
  const state = stateOf(shop);
  const { alerts, ai } = shop;
  const onOff = (on) => (on ? "On" : "Off");
  const stands = {
    summary: shop.n > 0 && rating(shop.avg),
    questions: asked,
    reviews: onOff(shop.page),
    branches: num(shop.branches.length),
    logins: num(shop.logins.length),
    billing: state === "late" && <span className="bad">Late</span>,
    alerts: alerts.on && alerts.trouble ? <span className="bad">Stopped</span> : onOff(alerts.on || ai.on),
  };
  return (
    <aside className={open ? "panel open" : "panel"} aria-label={shop.name}>
      <header>
        <ShopLogo shop={shop} size={68} />
        <div>
          <b>{shop.name}</b>
          <p>
            {hostOf(shop)}
            <IconButton icon="copy" label="Copy the address" onClick={() => copy(`https://${hostOf(shop)}`)} />
          </p>
        </div>
        <Mark state={state}>{state === "late" && lateText(shop)}</Mark>
        <button type="button" aria-label={`Everything about ${shop.name}`} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon name="down" size={18} />
        </button>
      </header>
      <nav aria-label={`Parts of ${shop.name}`} onClick={(event) => event.target.closest("a") && setOpen(false)}>
        {panelFor().map(([group, rows]) => (
          <div key={group}>
            {group && <h2>{group}</h2>}
            {rows.map(([name, icon, ids]) => (
              <a key={name} href={shopHref(shop, ids[0])} aria-current={ids.includes(section) ? "page" : undefined}>
                <Icon name={icon} size={18} />
                <span>{name}</span>
                {stands[ids[0]] && <small>{stands[ids[0]]}</small>}
              </a>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
