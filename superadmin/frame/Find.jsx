import { useEffect, useRef, useState } from "react";
import { STATES } from "../lib/choices";
import { go, shopHref, useRoute } from "../lib/route";
import { pagesFor, SECTIONS, sectionsFor } from "../lib/sections";
import { isOpen, ownerLogin, stateOf } from "../lib/shops";
import Icon from "../ui/Icon";
import { useOutside } from "../ui/outside";
import { ShopLogo } from "../ui/Parts";

// THE SEARCH ON TOP: shops, their settings and the pages of this site. Ctrl K or "/" opens it.
const MOST = 9;

function look(text, all, here) {
  const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const fits = (where) => words.every((word) => where.toLowerCase().includes(word));
  const shops = all.filter(isOpen);
  const shopRow = (shop) => ({ href: shopHref(shop), shop, name: shop.name, more: STATES[stateOf(shop)] });
  const partRow = (shop, id) => ({ href: shopHref(shop, id), shop, name: SECTIONS[id][0], more: shop.name });
  const pages = pagesFor().map(([id, name, icon, , also]) => ({ href: `#/${id}`, icon, name, more: "Page", also }));
  if (!words.length) return [...shops.map(shopRow), ...pages].slice(0, MOST);

  const found = shops.filter((shop) => fits(`${shop.name} ${shop.slug} ${shop.owner} ${ownerLogin(shop)}`));
  const parts = shops
    .filter((shop) => !found.includes(shop))
    .sort((a, b) => (b.slug === here) - (a.slug === here))
    .flatMap((shop) => sectionsFor().filter((id) => fits(`${shop.name} ${shop.slug} ${SECTIONS[id][0]} ${SECTIONS[id][2]}`)).map((id) => partRow(shop, id)));
  const inside = found.length === 1 ? sectionsFor().slice(1).map((id) => partRow(found[0], id)) : [];
  return [...found.map(shopRow), ...pages.filter((page) => fits(`${page.name} ${page.also}`)), ...parts, ...inside].slice(0, MOST);
}

export default function Find({ shops, finding, setFinding }) {
  const here = useRoute().shop;
  const input = useRef(null);
  const list = useRef(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [on, setOn] = useState(0);
  const found = open ? look(text, shops, here) : [];
  const box = useOutside(open, close);

  function close() {
    setOpen(false);
    setText("");
    setOn(0);
    setFinding(false);
    input.current.blur();
  }
  useEffect(() => {
    const key = (event) => {
      const typing = event.target.closest?.("input, textarea, .sel, dialog");
      if (!((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") && !(event.key === "/" && !typing)) return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      setFinding(true);
      input.current.focus();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [setFinding]);
  useEffect(() => void (finding && input.current.focus()), [finding]);
  useEffect(() => void list.current?.children[on]?.scrollIntoView({ block: "nearest" }), [on]);

  function onKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOn(Math.max(0, Math.min(found.length - 1, on + (event.key === "ArrowDown" ? 1 : -1))));
    }
    if (event.key === "Enter" && found[on]) {
      close();
      go(found[on].href);
    }
  }

  return (
    <div id="find" role="search" ref={box}>
      <Icon name="search" size={17} />
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls="found"
        aria-autocomplete="list"
        aria-activedescendant={open && found.length ? `found-${on}` : undefined}
        aria-label="Search shops, settings and pages"
        placeholder="Search shops, settings and pages"
        autoComplete="off"
        spellCheck="false"
        value={text}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        onChange={(event) => {
          setOpen(true);
          setText(event.target.value);
          setOn(0);
        }}
      />
      <kbd>Ctrl K</kbd>
      <div id="found" ref={list} role="listbox" aria-label="Found" hidden={!open} onClick={(event) => event.target.closest("a") && close()}>
        {found.map((row, i) => (
          <a key={row.href} role="option" id={`found-${i}`} href={row.href} aria-selected={i === on}>
            {row.shop ? (
              <ShopLogo shop={row.shop} size={26} />
            ) : (
              <i>
                <Icon name={row.icon} size={17} />
              </i>
            )}
            <span>{row.name}</span>
            <small>{row.more}</small>
          </a>
        ))}
        {!found.length && <p className="empty">Nothing found.</p>}
      </div>
    </div>
  );
}
