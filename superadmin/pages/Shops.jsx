import { change } from "../lib/ask";
import { DELETE_DAYS } from "../lib/choices";
import { dayOf, gap, show, today } from "../lib/days";
import { exportShop } from "../lib/exports";
import { usePick } from "../lib/picks";
import { shopHref } from "../lib/route";
import { amountDue, hostOf, inTime, isKept, lateText, monthsOf, ownerLogin, perWhat, stateOf } from "../lib/shops";
import { num, plural, usd } from "../lib/text";
import { Search, Seg } from "../ui/Form";
import { VisLine } from "../ui/Figures";
import { Card, Head, IconButton, LinkButton, Mark, Pair, ShopLogo, starred, Who } from "../ui/Parts";
import { confirm } from "../ui/Popup";
import { ShopLink } from "../ui/ShopLink";
import Table, { inOrder } from "../ui/Table";
import WorkButton, { WorkIcon } from "../ui/WorkButton";

// SHOPS: the way in to every shop
const FILTERS = {
  all: ["All", (state) => state !== "deleted"],
  active: ["Active", (state) => ["active", "soon", "late"].includes(state)],
  pay: ["To pay", (state) => state === "soon" || state === "late"],
  setup: ["In setup", (state) => state === "setup"],
  suspended: ["Suspended", (state) => state === "suspended"],
  deleted: ["Deleted", (state) => state === "deleted"],
};
const SORT = {
  name: (s) => s.name.toLowerCase(),
  branches: (s) => s.branches.length,
  reviews: (s) => s.n,
  average: (s) => s.avg || 0,
  price: (s) => amountDue(s) / monthsOf(s),
  until: (s) => s.until || "9",
};

export const askDropSetup = (shop, after) =>
  confirm({
    title: `Delete ${shop.name}?`,
    text: "It never went live. What was typed is erased now and can't come back.",
    yes: "Delete",
    red: true,
    work: async () => {
      const { error } = await change("superadmin_delete_shop", { shop: shop.id });
      if (!error) after?.();
      return error;
    },
    done: `${shop.name} is deleted`,
  });

export default function Shops({ shops }) {
  const [filter, setFilter] = usePick("shops/filter", "all");
  const [q, setQ] = usePick("shops/q", "");
  const [by, setBy] = usePick("shops/sort", "name");
  const words = q.trim().toLowerCase();
  const list = shops.filter((s) => FILTERS[filter][1](stateOf(s)) && (!words || `${s.name} ${s.slug} ${s.owner} ${ownerLogin(s)}`.toLowerCase().includes(words)));
  return (
    <>
      <Head title="Shops">
        <LinkButton icon="plus" need="full" href="#/new">
          New shop
        </LinkButton>
      </Head>
      <Card className="flush">
        <div className="bar">
          <Seg
            label="Show"
            className="plain"
            value={filter}
            onChange={setFilter}
            options={Object.entries(FILTERS).map(([id, [name, fits]]) => [
              id,
              <>
                {name} <small>{shops.filter((s) => fits(stateOf(s))).length}</small>
              </>,
            ])}
          />
          <Search label="Search shops and owners" value={q} onChange={setQ} />
        </div>
        <Table
          className="open all"
          empty="No shop here."
          sort={{ by, set: setBy }}
          columns={[
            ["Shop", "", "name"],
            ["Owner"],
            ["Branches", "n", "branches"],
            ["Reviews", "n", "reviews"],
            ["12 weeks", "xl no-phone"],
            ["Average", "n far", "average"],
            ["Subscription", "n far", "price"],
            ["Paid until", "less", "until"],
            ["Status", "state"],
            ["", "end"],
          ]}
          rows={inOrder(list, by, SORT).map((shop) => ({ key: shop.id, className: isKept(shop) ? "" : "dim", cells: cellsOf(shop) }))}
        />
      </Card>
    </>
  );
}

function cellsOf(shop) {
  const state = stateOf(shop);
  return [
    <Who pic={<ShopLogo shop={shop} size={38} />} first={<ShopLink shop={shop} />} second={hostOf(shop)} />,
    <Pair first={shop.owner || "–"} second={ownerLogin(shop) || "No login yet"} />,
    num(shop.branches.length),
    num(shop.n),
    shop.n ? <VisLine values={shop.weeks} /> : "–",
    starred(shop.avg),
    state === "setup" ? "–" : `${usd(amountDue(shop))} a ${perWhat(shop)}`,
    state === "deleted" ? erasedIn(shop) : shop.until ? <Pair first={show(shop.until)} second={state === "suspended" ? "" : state === "late" ? lateText(shop) : inTime(gap(shop.until, today()))} /> : "–",
    <Mark state={state} />,
    <Acts shop={shop} state={state} />,
  ];
}
const erasedIn = (shop) => {
  const left = DELETE_DAYS - gap(today(), dayOf(shop.deleted));
  return left > 0 ? `Erased in ${plural(left, "day")}` : "Erased tonight";
};

function Acts({ shop, state }) {
  if (state === "setup") {
    return (
      <>
        <IconButton icon="trash" need="full" label={`Delete ${shop.name}`} onClick={() => askDropSetup(shop)} />
        <LinkButton kind="line small" need="full" href={`#/new/${shop.slug}`}>
          Continue<span className="sr"> {shop.name}</span>
        </LinkButton>
      </>
    );
  }
  if (state === "deleted") {
    return (
      <>
        <WorkIcon icon="download" need="full" label={`Download the data of ${shop.name}`} work={() => exportShop(shop)} done="Downloaded" />
        <WorkButton kind="line small" need="full" work={async () => (await change("superadmin_restore_shop", { shop: shop.id })).error} done={`${shop.name} is back`}>
          Restore<span className="sr"> {shop.name}</span>
        </WorkButton>
      </>
    );
  }
  return (
    <LinkButton kind="line small" className="manage" href={shopHref(shop)}>
      Manage<span className="sr"> {shop.name}</span>
    </LinkButton>
  );
}
