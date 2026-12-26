import { useHealth, useLog, useMonths, usePayments } from "../lib/data";
import { monthName, monthOf, today } from "../lib/days";
import { can } from "../lib/me";
import { needsOf } from "../lib/needs";
import { usePick } from "../lib/picks";
import { branchCount, collectedIn, isKept, lastMonths, monthlyOf, runningTotal, stateOf, weeksOf } from "../lib/shops";
import { num, plural, sum, usd } from "../lib/text";
import { Seg } from "../ui/Form";
import { Figure, Figures, FigureShapes, VisDots, VisLine } from "../ui/Figures";
import { Button, Card, Empty, Head, LinkButton, Mark, ShopLogo, starred, Waiting, Who } from "../ui/Parts";
import { ShopLink } from "../ui/ShopLink";
import Story from "../ui/Story";
import Table from "../ui/Table";
import MonthBars from "./MonthBars";
import { Needs } from "./Needs";

// OVERVIEW: four numbers, the last year, what needs attention, the busiest shops and what was done last
export default function Overview({ shops }) {
  const payments = usePayments();
  return (
    <>
      <Head title="Overview">
        {can("see") && <Services />}
        <LinkButton icon="plus" need="full" href="#/new">
          New shop
        </LinkButton>
      </Head>
      {payments.data ? <Numbers shops={shops} payments={payments.data} /> : payments.error ? <Waiting error={payments.error} /> : <FigureShapes />}
      <div className="main-side">
        <Trend payments={payments} />
        <NeedsCard shops={shops} />
      </div>
      {can("see") ? (
        <div className="main-side">
          <Busiest shops={shops} />
          <Recent shops={shops} />
        </div>
      ) : (
        <Busiest shops={shops} />
      )}
    </>
  );
}

function Services() {
  const { data } = useHealth();
  const open = data?.open.length;
  return (
    data && (
      <a className={`st ${open ? "late" : "active"}`} href="#/health">
        {open ? plural(open, "failure") : "No failures"}
      </a>
    )
  );
}

function Numbers({ shops, payments }) {
  const kept = shops.filter(isKept);
  const live = kept.filter((s) => s.status === "active");
  const count = (status) => kept.filter((s) => s.status === status).length;
  const month = monthOf(today());
  const taking = kept.flatMap((s) => s.branches.map((b) => (s.status === "active" && b.open ? "active" : "off"))).sort();
  return (
    <Figures
      id="overview"
      cells={[
        {
          name: "Total revenue",
          value: usd(sum(payments, (p) => p.amount)),
          note: `${usd(collectedIn(payments, month))} in ${monthName(month, { month: "long" })}`,
          href: "#/billing/payments",
          icon: "wallet",
          vis: <VisLine values={runningTotal(lastMonths(12), (m) => collectedIn(payments, m))} />,
          main: true,
        },
        { name: "Total reviews", value: num(sum(kept, (s) => s.n)), note: `${num(sum(kept, (s) => s.n30))} in the last 30 days`, href: "#/shops", icon: "star", vis: <VisLine values={weeksOf(kept)} /> },
        {
          name: "Shops",
          value: num(kept.length),
          note: [
            [live.length, "active"],
            [count("setup"), "in setup"],
            [count("suspended"), "suspended"],
          ]
            .filter(([n]) => n)
            .map(([n, text]) => `${num(n)} ${text}`)
            .join(", "),
          href: "#/shops",
          icon: "bag",
          vis: <VisDots states={[...live.map(() => "active"), ...Array(count("setup")).fill("setup"), ...Array(count("suspended")).fill("off")]} />,
        },
        { name: "Branches", value: num(taking.length), note: `${num(taking.filter((b) => b === "active").length)} taking reviews`, href: "#/shops", icon: "pin", vis: <VisDots states={taking} /> },
      ]}
    />
  );
}

function Trend({ payments }) {
  const [kind, setKind] = usePick("overview/trend", "money");
  const money = kind === "money";
  const reviews = useMonths(!money);
  const { data, error } = money ? payments : reviews;
  const as = money ? usd : num;
  const months = lastMonths(12);
  const of = (m) => (money ? collectedIn(data, m) : data[m] || 0);
  // an average month: the full ones since the first with something in it (this month isn't over yet)
  const full = data ? months.slice(0, -1) : [];
  const first = full.findIndex((m) => of(m) > 0);
  const mean = first < 0 ? 0 : sum(full.slice(first), of) / (full.length - first);
  return (
    <Card
      title="Last 12 months"
      acts={
        <Seg
          label="Show"
          value={kind}
          onChange={setKind}
          options={[
            ["money", "Revenue"],
            ["reviews", "Reviews"],
          ]}
        />
      }
    >
      {data ? (
        <>
          <p className="big">
            <Figure value={as(sum(months, of))} />
            {money ? "collected" : "reviews"}
            {mean > 0 && <span className="key">{as(Math.round(mean))} in an average month</span>}
          </p>
          <MonthBars
            months={months}
            of={of}
            mean={mean}
            label={money ? "Revenue by month" : "Reviews by month"}
            second={money ? "Revenue" : "Reviews"}
            read={(p) => (money ? usd(p.v) : plural(p.v, "review"))}
            tick={as}
            height={224}
          />
        </>
      ) : (
        <Waiting error={error} count={7} />
      )}
    </Card>
  );
}

const FIRST = 5;
function NeedsCard({ shops }) {
  const [all, setAll] = usePick("overview/needs", false);
  const needs = needsOf(shops);
  const title = (
    <>
      Needs attention {needs.length > 0 && <em>{needs.length}</em>}
    </>
  );
  return (
    <Card
      className="flush"
      title={title}
      acts={
        needs.length > FIRST && (
          <Button kind="text small" onClick={() => setAll(!all)}>
            {all ? "Show fewer" : `Show all ${needs.length}`}
          </Button>
        )
      }
    >
      {needs.length ? <Needs list={all ? needs : needs.slice(0, FIRST)} /> : <Empty>Nothing right now.</Empty>}
    </Card>
  );
}

// the shops with the most reviews in 30 days
function Busiest({ shops }) {
  const list = shops.filter((s) => s.status === "active").sort((a, b) => b.n30 - a.n30).slice(0, 5);
  return (
    <Card
      className="flush"
      title="Busiest shops"
      acts={
        <a className="more" href="#/shops">
          All shops
        </a>
      }
    >
      <Table
        className="open thirds"
        empty="No active shop yet."
        columns={[["Shop"], ["30 days", "n"], ["12 weeks", "far no-phone"], ["Average", "n"], ["A month", "n far"], ["Status", "state"]]}
        rows={list.map((shop) => ({
          key: shop.id,
          cells: [
            <Who pic={<ShopLogo shop={shop} />} first={<ShopLink shop={shop} />} second={branchCount(shop.branches.length)} />,
            num(shop.n30),
            <VisLine values={shop.weeks} />,
            starred(shop.avg30),
            usd(Math.round(monthlyOf(shop))),
            <Mark state={stateOf(shop)} />,
          ],
        }))}
      />
    </Card>
  );
}

function Recent({ shops }) {
  const { data, error } = useLog({ type: "-signin" }, null, null, 5);
  return (
    <Card
      className="flush"
      title="Recent activity"
      acts={
        <a className="more" href="#/activity">
          Open the log
        </a>
      }
    >
      {!data ? (
        <div className="pad">
          <Waiting error={error} count={6} />
        </div>
      ) : data.length ? (
        <Story list={data} shops={shops} />
      ) : (
        <Empty>Nothing was done yet.</Empty>
      )}
    </Card>
  );
}
