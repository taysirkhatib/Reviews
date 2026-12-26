import { can } from "../lib/me";
import { setPick } from "../lib/picks";
import { shopHref } from "../lib/route";
import { openLogin } from "../popups/Login";
import { say } from "../popups/Message";
import { openPay } from "../popups/Pay";
import { TryAgain } from "../popups/Report";
import { Button, LinkButton, Pair, ShopLogo } from "../ui/Parts";

// WHAT NEEDS ATTENTION (lib/needs.js) as a list: on the Overview each has the button that solves it, under the bell none
const toRead = ({ act, shop, branch }) => {
  if (act !== "see") return;
  setPick(`${shop.id}/branch`, branch.id);
  setPick(`${shop.id}/days`, 30);
};
const hrefOf = ({ shop, to }) => (to ? shopHref(shop, to) : can("full") ? `#/new/${shop.slug}` : "#/shops");

export const Needs = ({ list, small = false }) => (
  <ul className="needs">
    {list.map((need) => (
      <li key={need.key} className={need.tone}>
        <ShopLogo shop={need.shop} size={small ? 34 : 36} />
        <a href={hrefOf(need)} onClick={() => toRead(need)}>
          <Pair first={need.name} second={need.what} />
        </a>
        {!small && <Solve need={need} />}
      </li>
    ))}
  </ul>
);

function Solve({ need }) {
  const { act, shop } = need;
  const forShop = <span className="sr">, {shop.name}</span>;
  const there = (name, needs) => (
    <LinkButton kind="line small" need={needs} href={hrefOf(need)} onClick={() => toRead(need)}>
      {name}
      {forShop}
    </LinkButton>
  );
  const does = (name, needs, onClick) => (
    <Button kind="line small" need={needs} onClick={onClick}>
      {name}
      {forShop}
    </Button>
  );
  if (act === "pay") return does("Record payment", "money", () => openPay(shop));
  if (act === "remind") return does("Remind", "money", () => say("reminder", "Payment reminder", shop));
  if (act === "resume") return there("Continue", "full");
  if (act === "owner") return does("Add a login", "full", () => openLogin(shop));
  if (act === "alerts") return there("Fix it", "full");
  if (act === "reports") return <TryAgain shop={shop} />;
  if (act === "see") return there("See why", "see");
  if (act === "codes") return there("QR codes", "see");
  return does("Message", "full", () => say("checkin", "Message", shop));
}
