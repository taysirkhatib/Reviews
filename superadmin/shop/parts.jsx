import { change } from "../lib/ask";
import { addMonths, DAY_MONTH, gap, show, today } from "../lib/days";
import { can } from "../lib/me";
import { usePick } from "../lib/picks";
import { shopHref } from "../lib/route";
import { SECTIONS, tabsFor } from "../lib/sections";
import { lateText, managersOf, monthsOf, stateOf } from "../lib/shops";
import { plural } from "../lib/text";
import { openLogin } from "../popups/Login";
import { openPay } from "../popups/Pay";
import Icon from "../ui/Icon";
import { Button, LinkButton, Meter, StarRow, Tabs } from "../ui/Parts";
import Select from "../ui/Select";
import WorkButton from "../ui/WorkButton";

// WHAT THE PARTS OF ONE SHOP SHARE
export const Back = () => (
  <a className="back" href="#/shops">
    <Icon name="left" size={14} />
    All shops
  </a>
);

// back on at once while its paid time still runs; after that it starts with a payment
export function TurnOn({ shop, kind = "" }) {
  if (!shop.until || shop.until < today()) {
    return (
      <Button kind={kind} need="money" onClick={() => openPay(shop)}>
        Turn back on
      </Button>
    );
  }
  return (
    <WorkButton kind={kind} need="full" work={async () => (await change("superadmin_set_status", { shop: shop.id, to_status: "active" })).error} done={`${shop.name} is back on`}>
      Turn back on
    </WorkButton>
  );
}

// the row under the tabs: the other parts of the open tab, and what can be done in this one
export function Under({ shop, section, children }) {
  const [, ids] = tabsFor().find(([, list]) => list.includes(section));
  const acts = [children].flat().some(Boolean);
  if (ids.length < 2 && !acts) return null;
  return (
    <div className="under">
      {ids.length > 1 && <Tabs className="subs" label="In this tab" links={ids.map((id) => [shopHref(shop, id), SECTIONS[id][0], id === section])} />}
      {acts && <div className="acts">{children}</div>}
    </div>
  );
}

// ── one branch or all of them; Summary and Calendar stay on the same one ──
export const useBranch = (shop) => {
  const [id, setId] = usePick(`${shop.id}/branch`, "all");
  return [shop.branches.some((b) => b.id === id) ? id : "all", setId];
};
export const BranchPick = ({ shop, value, onChange }) => <Select label="Branch" value={value} onChange={onChange} options={[["all", "All branches"], ...shop.branches.map((b) => [b.id, b.name])]} />;

export const NoReviews = ({ shop }) => (
  <section className="card blank">
    <h2>No reviews yet</h2>
    <p>They show here as soon as guests scan the QR codes.</p>
    <LinkButton kind="line" need="see" href={shopHref(shop, "branches")}>
      Open the branches
    </LinkButton>
  </section>
);

export const VisStars = ({ value }) =>
  value !== null && (
    <span className="vis v-stars">
      <StarRow value={value} size={15} />
    </span>
  );

// the login of a branch's manager, or a button to make it (for a cell of a table)
export const managerCell = (shop, branch) =>
  managersOf(shop, branch.id)[0]?.email ||
  (can("full") ? (
    <Button kind="text small" onClick={() => openLogin(shop, null, branch)}>
      Add a login<span className="sr"> for {branch.name}</span>
    </Button>
  ) : (
    "–"
  ));

// how much of the paid time is used up
export function PaidTime({ shop }) {
  if (!shop.until) return null;
  const from = addMonths(shop.until, -monthsOf(shop));
  const left = gap(shop.until, today());
  const ended = shop.status === "suspended" ? `Ended ${plural(-left, "day")} ago` : lateText(shop);
  return (
    <div className={`paid ${stateOf(shop)}`}>
      <p>
        <b>{left < 0 ? ended : left ? `${plural(left, "day")} left` : "Ends today"}</b>
        <small>
          {show(from, DAY_MONTH)} to {show(shop.until, DAY_MONTH)}
        </small>
      </p>
      <Meter part={gap(today(), from) / gap(shop.until, from)} />
    </div>
  );
}
