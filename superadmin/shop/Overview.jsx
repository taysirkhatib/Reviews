import { keepLabel } from "../lib/choices";
import { useAlerts, useDays, usePayments, useShop } from "../lib/data";
import { DAY_MONTH, show, today } from "../lib/days";
import { can } from "../lib/me";
import { phoneText } from "../lib/messages";
import { setPick } from "../lib/picks";
import { shopHref } from "../lib/route";
import { amountDue, averageOf, branchCount, collectedIn, daysOf, lastMonths, openBranches, ownerLogin, ownersOf, rating, runningTotal, seenText, weeksOf } from "../lib/shops";
import { cost, num, percent, plural, sum, usd } from "../lib/text";
import { NO_FILTER } from "../pages/Customers";
import Chart from "../ui/Chart";
import { Figures, VisDots, VisLine, VisRing } from "../ui/Figures";
import Icon from "../ui/Icon";
import { Card, Empty, Face, Facts, Mark, OnOff, Pair, starred, Waiting, Who } from "../ui/Parts";
import Table from "../ui/Table";
import { managerCell, PaidTime, VisStars } from "./parts";

// A SHOP > OVERVIEW: how it does, its owner, what it pays, and what is switched on
export default function Overview({ shop }) {
  const payments = usePayments().data?.filter((p) => p.shop === shop.id);
  return (
    <>
      {shop.status === "suspended" && <p className="notice">Suspended. Its rating page and logins are off, and its data is kept.</p>}
      <Numbers shop={shop} payments={payments} />
      <div className="main-side">
        <div className="col">
          <LastDays shop={shop} />
          <Branches shop={shop} />
        </div>
        <div className="col">
          <Owner shop={shop} />
          <Subscription shop={shop} last={payments?.[0]} />
        </div>
      </div>
      {can("see") && <Extras shop={shop} />}
    </>
  );
}

const More = ({ shop, section, need, children }) =>
  can(need) && (
    <a className="more" href={shopHref(shop, section)}>
      {children}
    </a>
  );

function Numbers({ shop, payments }) {
  const guests = useShop(shop).data?.customers;
  const taking = shop.status === "active" ? openBranches(shop) : 0;
  const see = can("see");
  return (
    <Figures
      id={shop.id}
      cells={[
        { name: "Total reviews", value: num(shop.n), note: `${num(shop.n30)} in the last 30 days`, href: shopHref(shop, "summary"), icon: "chat", vis: shop.n > 0 && <VisLine values={weeksOf([shop])} />, main: true },
        { name: "Average rating", value: rating(shop.avg), note: shop.n30 ? `${rating(shop.avg30)} in the last 30 days` : "None in the last 30 days", href: shopHref(shop, "summary"), icon: "star", vis: <VisStars value={shop.avg} /> },
        {
          name: "Branches",
          value: num(shop.branches.length),
          note: `${num(taking)} taking reviews`,
          href: see ? shopHref(shop, "branches") : undefined,
          icon: "pin",
          vis: <VisDots states={shop.branches.map((b) => (taking && b.open ? "active" : "off"))} />,
        },
        {
          name: "Customers",
          value: guests ? num(guests.n) : "–",
          note: guests?.n ? `${percent(guests.back, guests.n)}% came back` : guests && "Nobody yet",
          ...(see && {
            href: "#/customers",
            onClick: () => {
              setPick("customers/filters", { ...NO_FILTER, shop: shop.id });
              setPick("customers/page", 0);
            },
          }),
          icon: "users",
          vis: guests?.n > 0 && <VisRing part={guests.back / guests.n} />,
        },
        {
          name: "Paid so far",
          value: payments ? usd(sum(payments, (p) => p.amount)) : "–",
          note: payments && plural(payments.length, "payment"),
          href: shopHref(shop, "billing"),
          icon: "wallet",
          vis: payments?.length > 0 && <VisLine values={runningTotal(lastMonths(12), (m) => collectedIn(payments, m))} />,
        },
      ]}
    />
  );
}

function LastDays({ shop }) {
  const { data, error } = useDays(shop);
  const rows = data && daysOf(data.rows, "all", 30);
  return (
    <Card
      title="Reviews in the last 30 days"
      acts={
        <More shop={shop} section="summary">
          All its numbers
        </More>
      }
    >
      {!shop.n ? (
        <Empty>They show here as soon as guests scan the QR codes.</Empty>
      ) : rows ? (
        <Chart
          points={rows.map((r) => ({
            key: r.day,
            name: show(r.day, { weekday: "short", ...DAY_MONTH }),
            axis: show(r.day, DAY_MONTH),
            v: r.n,
            tone: r.day === today() ? "part" : "",
            more: r.n ? `average ${rating(averageOf(r))}` : "",
          }))}
          label="Reviews by day"
          second="Reviews"
          read={(p) => plural(p.v, "review")}
          mean={sum(rows, (r) => r.n) / rows.length}
          height={206}
        />
      ) : (
        <Waiting error={error} count={6} />
      )}
    </Card>
  );
}

const Branches = ({ shop }) => (
  <Card
    className="flush"
    title="Branches"
    acts={
      <More shop={shop} section="branches" need="see">
        Manage
      </More>
    }
  >
    <Table
      className="thirds"
      columns={[["Branch"], ["Reviews", "n"], ["Average", "n"], ["30 days", "n mid"], ["Manager's login", "far full"], ["Status", "state"]]}
      rows={shop.branches.map((b) => ({ key: b.id, cells: [<b>{b.name}</b>, num(b.n), starred(b.avg), num(b.n30), managerCell(shop, b), <Mark state={b.open ? "active" : "suspended"}>{b.open ? "Open" : "Closed"}</Mark>] }))}
    />
  </Card>
);

function Owner({ shop }) {
  const seen = ownersOf(shop).map((l) => l.seen).filter(Boolean).sort().at(-1);
  return (
    <Card
      title="Owner"
      acts={
        <More shop={shop} section="details" need="see">
          Edit
        </More>
      }
    >
      <Who pic={<Face name={shop.owner} />} first={shop.owner} second={ownerLogin(shop) || "No login yet"} />
      <Facts rows={[can("money") && ["WhatsApp", phoneText(shop)], ["Logins", num(shop.logins.length)], ["Last sign-in", seenText(seen)], shop.notes && ["Notes", shop.notes]]} />
    </Card>
  );
}

const Subscription = ({ shop, last }) => (
  <Card
    title="Subscription"
    acts={
      <More shop={shop} section="billing">
        Open billing
      </More>
    }
  >
    <PaidTime shop={shop} />
    <Facts
      rows={[
        ["Price", `${usd(shop.price)} a branch, ${shop.period === "year" ? "yearly" : "monthly"}`],
        ["Next amount", `${usd(amountDue(shop))} for ${branchCount(openBranches(shop))}`],
        ["Paid until", shop.until && show(shop.until)],
        ["Last payment", last && `${usd(last.amount)} on ${show(last.on)}`],
      ]}
    />
  </Card>
);

// what is switched on, each with where it is changed
function Extras({ shop }) {
  const { data } = useShop(shop);
  const alerts = useAlerts(shop).data;
  const { on, trouble } = shop.alerts;
  const anybody = alerts && (alerts.group || Object.keys(alerts.branches).length);
  const rows = [
    ["spark", "AI reports", <OnOff on={shop.ai.on} />, !shop.ai.on ? "Nothing is sent to OpenAI" : data && `${num(data.ai.month)} this month${data.ai.month ? `, ${cost(data.ai.cost)}` : ""}`, "alerts"],
    [
      "send",
      "Telegram alerts",
      on && trouble ? <Mark state="late">Stopped</Mark> : <OnOff on={on} />,
      on && trouble ? <span className="bad">Telegram refused an alert</span> : alerts && (on ? `From ${alerts.stars} ★ or less` : anybody ? "Low reviews aren't sent" : "Nobody gets them yet"),
      "alerts",
    ],
    ["star", "Public reviews page", <OnOff on={shop.page} />, !shop.page ? "Closed to everyone" : data && `${plural(data.picks || 0, "comment")} shown`, "reviews"],
    ["database", "Reviews are kept", null, shop.keep ? `For ${keepLabel(shop.keep).toLowerCase()}` : "Forever", "data"],
  ];
  return (
    <section className="card flush extras">
      {rows.map(([icon, name, mark, text, section]) => (
        <a key={name} href={shopHref(shop, section)}>
          <i>
            <Icon name={icon} size={18} />
          </i>
          <span>
            <Pair first={name} second={text} />
          </span>
          {mark}
        </a>
      ))}
    </section>
  );
}
