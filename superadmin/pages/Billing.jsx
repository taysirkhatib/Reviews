import { METHODS } from "../lib/choices";
import { usePayments } from "../lib/data";
import { addMonths, monthName, monthOf, show, today } from "../lib/days";
import { exportPayments, exportSubscriptions } from "../lib/exports";
import { usePick } from "../lib/picks";
import { useRoute } from "../lib/route";
import { amountDue, branchCount, collectedIn, endOf, incomeOn, isKept, lastMonths, lateText, moneyNow, monthlyOf, openBranches, perWhat, stateOf } from "../lib/shops";
import { plural, sum, usd } from "../lib/text";
import { say } from "../popups/Message";
import { openPay } from "../popups/Pay";
import { Figure, Figures, FigureShapes, VisLine, VisLogos, VisRing } from "../ui/Figures";
import { BarRows, Button, Card, Empty, Head, IconButton, LinkButton, Mark, Pair, ShopLogo, Tabs, Waiting, Who } from "../ui/Parts";
import { ShopLink } from "../ui/ShopLink";
import Table from "../ui/Table";
import WorkButton from "../ui/WorkButton";
import MonthBars from "./MonthBars";

// BILLING: what every shop pays, and the payments
export default function Billing({ shops }) {
  const { tab } = useRoute();
  const { data: payments, error } = usePayments();
  const paid = tab === "payments";
  return (
    <>
      <Head title="Billing & subscriptions">
        <WorkButton kind="line" icon="download" need="money" disabled={!payments} work={() => (paid ? exportPayments(payments, shops) : exportSubscriptions(shops.filter(isKept)))} done="Downloaded">
          Export CSV
        </WorkButton>
      </Head>
      {payments ? <Money shops={shops} payments={payments} /> : error ? <Waiting error={error} /> : <FigureShapes />}
      <Tabs
        label="Billing"
        links={[
          ["#/billing", "Subscriptions", !paid],
          ["#/billing/payments", "Payments", paid],
        ]}
      />
      {payments && (paid ? <Payments shops={shops} payments={payments} /> : <Subscriptions shops={shops} payments={payments} />)}
    </>
  );
}

function Money({ shops, payments }) {
  const m = moneyNow(shops, payments);
  const monthly = sum(shops, monthlyOf);
  const months = lastMonths(12).slice(0, -1);
  return (
    <Figures
      id="billing"
      cells={[
        { name: "Monthly income", value: usd(Math.round(monthly)), note: `${usd(Math.round(monthly * 12))} a year`, icon: "trend", vis: <VisLine values={[...months.map((month) => incomeOn(payments, shops, endOf(month))), monthly]} />, main: true },
        { name: `Paid in ${monthName(monthOf(today()), { month: "long" })}`, value: usd(m.got), note: `of ${usd(m.wanted)} expected`, icon: "wallet", vis: <VisRing part={m.wanted ? m.got / m.wanted : 0} /> },
        { name: "Late", value: usd(m.lateSum), note: m.late.length ? m.late.map((s) => s.name).join(", ") : "Nobody", icon: "alert", vis: <VisLogos shops={m.late} /> },
        { name: "Due in 30 days", value: usd(m.soonSum), note: `from ${plural(m.soon.length, "shop")}`, icon: "calendar", vis: <VisLogos shops={m.soon} /> },
      ]}
    />
  );
}

// ── what each shop pays: the late ones first ──
const RANK = { late: 0, soon: 1, active: 2, setup: 3, suspended: 4 };
function Subscriptions({ shops, payments }) {
  const list = shops.filter(isKept).sort((a, b) => RANK[stateOf(a)] - RANK[stateOf(b)] || (a.until || "").localeCompare(b.until || "") || a.name.localeCompare(b.name));
  return (
    <Card className="flush">
      <Table
        className="open"
        empty="No shop yet."
        columns={[["Shop"], ["Plan", "far"], ["Amount", "n"], ["Paid until"], ["Last payment", "mid"], ["Status", "state"], ["", "end"]]}
        rows={list.map((shop) => {
          const last = payments.find((p) => p.shop === shop.id);
          const setup = shop.status === "setup";
          return {
            key: shop.id,
            cells: [
              <Who pic={<ShopLogo shop={shop} />} first={<ShopLink shop={shop} section="billing" />} second={shop.owner} />,
              setup ? "–" : <Pair first={`${usd(shop.price)} a branch`} second={`${branchCount(openBranches(shop))}, ${shop.period === "year" ? "yearly" : "monthly"}`} />,
              setup ? "–" : <Pair first={usd(amountDue(shop))} second={`a ${perWhat(shop)}`} />,
              shop.until ? show(shop.until) : "–",
              last ? <Pair first={usd(last.amount)} second={show(last.on)} /> : "–",
              <PaidMark shop={shop} />,
              setup ? (
                <LinkButton kind="line small" need="full" href={`#/new/${shop.slug}`}>
                  Continue setup
                </LinkButton>
              ) : (
                <>
                  <IconButton icon="whatsapp" need="money" label={`Reminder to ${shop.name}`} onClick={() => say("reminder", "Payment reminder", shop)} />
                  <Button kind="line small" need="money" onClick={() => openPay(shop)}>
                    Record payment
                  </Button>
                </>
              ),
            ],
          };
        })}
      />
    </Card>
  );
}
export function PaidMark({ shop }) {
  const state = stateOf(shop);
  return <Mark state={state}>{state === "active" ? "Paid" : state === "late" ? lateText(shop) : undefined}</Mark>;
}

// ── what came in: the year, and the payments of one month ──
function Payments({ shops, payments }) {
  const now = monthOf(today());
  const [month, setMonth] = usePick("billing/month", now);
  const months = lastMonths(12);
  const year = payments.filter((p) => months.includes(monthOf(p.on)));
  const ways = Object.entries(METHODS)
    .map(([id, name]) => ({ id, name, v: sum(year.filter((p) => p.method === id), (p) => p.amount) }))
    .filter((way) => way.v)
    .sort((a, b) => b.v - a.v);
  const list = payments.filter((p) => monthOf(p.on) === month);
  const by = (n) => monthOf(addMonths(`${month}-01`, n));
  return (
    <>
      <div className="main-side">
        <Card title="Income by month">
          <p className="big">
            <Figure value={usd(sum(year, (p) => p.amount))} />
            in 12 months
          </p>
          <MonthBars months={months} of={(m) => collectedIn(payments, m)} on={month} onPick={setMonth} label="Income by month" second="Collected" read={(p) => usd(p.v)} tick={usd} height={200} />
        </Card>
        <Card title="How they paid">
          {ways.length ? <BarRows rows={ways.map((way) => ({ id: way.id, name: way.name, part: way.v / ways[0].v, value: usd(way.v) }))} /> : <Empty>Nothing was paid yet.</Empty>}
        </Card>
      </div>
      <Card
        className="flush"
        title="Payments"
        acts={
          <>
            <IconButton icon="left" label="Month before" onClick={() => setMonth(by(-1))} />
            <b className="month-name">{monthName(month)}</b>
            <IconButton icon="right" label="Month after" disabled={month >= now} onClick={() => setMonth(by(1))} />
          </>
        }
      >
        <Table
          className="open"
          empty={`No payments in ${monthName(month)}.`}
          columns={[["Shop"], ["Amount", "n"], ["Paid on"], ["How", "mid"], ["Paid until", "mid"], ["", "end"]]}
          rows={list.map((p) => {
            const shop = shops.find((s) => s.id === p.shop);
            return {
              key: p.id,
              cells: [
                shop ? <Who pic={<ShopLogo shop={shop} size={32} />} first={<ShopLink shop={shop} section="billing" />} second={p.note} /> : <Pair first={p.name} second="Erased" />,
                <b>{usd(p.amount)}</b>,
                show(p.on),
                METHODS[p.method],
                show(p.until),
                shop && <PaymentActs shop={shop} payment={p} />,
              ],
            };
          })}
        />
        {list.length > 0 && (
          <footer className="pager">
            <span>{plural(list.length, "payment")}</span>
            <b>{usd(sum(list, (p) => p.amount))}</b>
          </footer>
        )}
      </Card>
    </>
  );
}
// the receipt, and changing it
export const PaymentActs = ({ shop, payment }) => (
  <>
    <IconButton icon="whatsapp" need="money" label={`Send the receipt to ${shop.name}`} onClick={() => say("receipt", "Send the receipt", shop, payment)} />
    <IconButton icon="edit" need="money" label="Change this payment" onClick={() => openPay(shop, payment)} />
  </>
);
