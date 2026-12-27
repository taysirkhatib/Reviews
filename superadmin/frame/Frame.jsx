import { useEffect, useState } from "react";
import { tryAgain } from "../lib/ask";
import { keepHere, keptHere } from "../lib/here";
import { useRoute } from "../lib/route";
import { pagesFor, SECTIONS } from "../lib/sections";
import PopupHost from "../ui/Popup";
import { Problem } from "../ui/Parts";
import Tip from "../ui/Tip";
import Toast from "../ui/Toast";
import Side from "./Side";
import Top from "./Top";

// THE FRAME OF EVERY PAGE: the menu on the left (on a phone it slides in), the bar on top, and what opens over the page.
export default function Frame({ shops, error, children }) {
  const route = useRoute();
  const [folded, setFolded] = useState(() => keptHere("rately-fold") === "1");
  const [menu, setMenu] = useState(false);
  const [finding, setFinding] = useState(false); // the search, open on a phone
  useEffect(() => {
    setMenu(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [route]);
  useEffect(() => {
    if (!menu) return undefined;
    const key = (event) => event.key === "Escape" && setMenu(false);
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [menu]);

  function fold() {
    keepHere("rately-fold", folded ? "" : "1");
    setFolded(!folded);
  }
  const inShop = route.page === "shop";
  const shop = shops?.find((s) => s.slug === route.shop);
  const page = [route.page, route.tab].filter(Boolean).join("/");
  const name = inShop ? `${SECTIONS[route.section]?.[0]}, ${shop?.name}` : pagesFor().find(([id]) => id === page || id === route.page)?.[1];

  return (
    <div className={[(folded || inShop) && "slim", inShop && "in-shop", menu && "menu", finding && "finding"].filter(Boolean).join(" ")}>
      <Side shops={shops} folded={folded || inShop} onFold={inShop ? undefined : fold} />
      <div id="shade" onClick={() => setMenu(false)} />
      <div id="page">
        <Top shops={shops} finding={finding} setFinding={setFinding} onMenu={() => setMenu(true)} />
        <main id="main">
          {error && <Problem again={tryAgain}>{error}</Problem>}
          {children}
        </main>
      </div>
      <p id="place" className="sr" aria-live="polite">
        {name}
      </p>
      <PopupHost />
      <Toast />
      <Tip />
    </div>
  );
}
