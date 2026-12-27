import { useState } from "react";
import { show, today } from "../lib/days";
import { needsOf } from "../lib/needs";
import { go, shopHref, useRoute } from "../lib/route";
import { isOpen } from "../lib/shops";
import Icon from "../ui/Icon";
import { useOutside } from "../ui/outside";
import Select from "../ui/Select";
import { Needs } from "../pages/Needs";
import Find from "./Find";
import { NIGHT, turnNight } from "./night";

// THE BAR ON TOP: the search, today, night colours and the bell. Inside a shop: which one, and the search as a button.
export default function Top({ shops, finding, setFinding, onMenu }) {
  const night = NIGHT.use();
  const route = useRoute();
  return (
    <header id="top">
      <button type="button" className="ib burger" aria-label="Open the menu" onClick={onMenu}>
        <Icon name="menu" size={21} />
      </button>
      {route.page === "shop" ? <Crumbs shops={shops || []} route={route} /> : <b className="phone-name">Rately</b>}
      <Find shops={shops || []} finding={finding} setFinding={setFinding} />
      <button type="button" className="ib find-open" aria-label="Search shops, settings and pages" onClick={() => setFinding(true)}>
        <Icon name="search" size={19} />
      </button>
      <span id="today">
        <Icon name="calendar" size={17} />
        {show(today(), { weekday: "long", day: "numeric", month: "long" })}
      </span>
      <button type="button" className="ib" id="night" aria-pressed={night} aria-label="Night colours" title="Night colours" onClick={turnNight}>
        <Icon name={night ? "sun" : "moon"} size={18} />
      </button>
      <Bell shops={shops || []} />
    </header>
  );
}

// all shops, and another one at the same part
function Crumbs({ shops, route: { shop, section } }) {
  const open = shops.filter(isOpen).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div id="crumbs">
      <a href="#/shops">
        <Icon name="left" size={16} />
        Shops
      </a>
      {open.some((s) => s.slug === shop) && (
        <>
          <Icon name="right" size={14} />
          <Select label="Shop" value={shop} onChange={(slug) => go(shopHref({ slug }, section))} options={open.map((s) => [s.slug, s.name])} />
        </>
      )}
    </div>
  );
}

function Bell({ shops }) {
  const [open, setOpen] = useState(false);
  const box = useOutside(open, () => setOpen(false));
  const needs = needsOf(shops);
  return (
    <div id="bell" ref={box}>
      <button type="button" className="ib" aria-expanded={open} aria-label={needs.length ? `Needs attention: ${needs.length}` : "Needs attention: nothing"} onClick={() => setOpen(!open)}>
        <Icon name="bell" size={19} />
        <em id="bell-n">{needs.length || ""}</em>
      </button>
      {open && (
        <div id="bell-pop" onClick={(event) => event.target.closest("a") && setOpen(false)}>
          <h2>Needs attention</h2>
          {needs.length ? <Needs list={needs} small /> : <p className="empty">Nothing right now.</p>}
        </div>
      )}
    </div>
  );
}
