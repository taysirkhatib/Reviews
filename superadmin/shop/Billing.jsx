import { useState } from "react";
import { METHODS } from "../lib/choices";
import { usePayments, useShop } from "../lib/data";
import { dayOf, show } from "../lib/days";
import { amountDue, branchCount, openBranches, owed, stateOf, turnPrice } from "../lib/shops";
import { plural, sum, usd } from "../lib/text";
import { PaidMark, PaymentActs } from "../pages/Billing";
import { say } from "../popups/Message";
import { askDeletePayment, openPay } from "../popups/Pay";
import { Field, Input, Seg } from "../ui/Form";
import { Button, Card, Facts, IconButton, Pair, Waiting } from "../ui/Parts";
import Table from "../ui/Table";
import { SaveBar, useDraft } from "./draft";
import { PaidTime, PartHead, TurnOn } from "./parts";

// A SHOP > BILLING: until when it is paid, its price, and its payments
export default function Billing({ shop }) {
  const about = useShop(shop);
  const payments = usePayments();
  const mine = payments.data?.filter((p) => p.shop === shop.id);
  const late = stateOf(shop) === "late";
  return (
    <>
      <PartHead shop={shop} section="billing">
        {shop.status === "suspended" ? (
          <TurnOn shop={shop} />
        ) : (
          <Button need="money" onClick={() => openPay(shop)}>
            Record payment
          </Button>
        )}
      </PartHead>
      <div className="side-main">
        <Card title="Subscription">
          <PaidTime shop={shop} />
          <Facts
            rows={[
              ["Payment", <PaidMark key="p" shop={shop} />],
              [late ? "To pay now" : "Next amount", `${usd(late ? owed(shop) : amountDue(shop))} for ${branchCount(openBranches(shop))}`],
              ["Paid until", shop.until && show(shop.until)],
              ["Paid so far", mine && usd(sum(mine, (p) => p.amount))],
              ["With Rately since", show(dayOf(shop.since))],
            ]}
          />
          <h3>Price</h3>
          {about.data ? <Price shop={shop} about={about.data} /> : <Waiting error={about.error} count={3} />}
        </Card>
        <Payments shop={shop} payments={mine} error={payments.error} />
      </div>
    </>
  );
}

function Price({ shop, about }) {
  const saved = { price: String(about.price ?? ""), period: about.period };
  const draft = useDraft({
    shop,
    part: "billing",
    need: "money",
    saved,
    at: about.now,
    send: (v) => ({ price: Number(v.price), period: v.period }),
    problem: (v) => (Number(v.price) > 0 ? "" : "The price must be over $0"),
  });
  const { price, period } = draft.v;
  // the same price for the other time; turned back to what it was, to the cent
  function turn(next) {
    if (next === period) return;
    const back = next === saved.period && Number(price) === turnPrice(saved.price, period);
    draft.set({ period: next, price: back ? saved.price : String(turnPrice(price, next)) });
  }
  const total = (Number(price) || 0) * openBranches(shop);
  return (
    <>
      <fieldset className="col" disabled={draft.locked}>
        <Field label="For each branch, in dollars">
          <Input type="number" min="0.01" step="any" inputMode="decimal" value={price} onChange={(v) => draft.set({ price: v })} />
        </Field>
        <Seg
          label="Paid every"
          value={period}
          onChange={turn}
          options={[
            ["month", "Monthly"],
            ["year", "Yearly"],
          ]}
        />
      </fieldset>
      <p className="soft">
        {usd(total)} every {period} for {branchCount(openBranches(shop))}
        {period === "year" && `, ${usd(Math.round((total / 12) * 100) / 100)} a month`}, from the next payment.
      </p>
      <SaveBar draft={draft} />
    </>
  );
}

const FIRST = 8;
function Payments({ shop, payments, error }) {
  const [all, setAll] = useState(false);
  return (
    <Card
      className="flush"
      title="Payments"
      acts={
        <Button kind="line small" icon="whatsapp" need="money" onClick={() => say("reminder", "Payment reminder", shop)}>
          Send a reminder
        </Button>
      }
    >
      {payments ? (
        <>
          <Table
            className="thirds"
            empty="No payments yet."
            columns={[["Paid on"], ["Amount", "n"], ["How"], ["Paid until", "mid"], ["", "end"]]}
            rows={payments.slice(0, all ? undefined : FIRST).map((p) => ({
              key: p.id,
              cells: [
                <Pair first={show(p.on)} second={p.note} />,
                <b>{usd(p.amount)}</b>,
                METHODS[p.method],
                show(p.until),
                <>
                  <PaymentActs shop={shop} payment={p} />
                  <IconButton icon="trash" need="money" label="Delete this payment" onClick={() => askDeletePayment(p)} />
                </>,
              ],
            }))}
          />
          {payments.length > FIRST && !all && (
            <footer className="pager">
              <span>
                {FIRST} of {plural(payments.length, "payment")}
              </span>
              <Button kind="text" onClick={() => setAll(true)}>
                Show all
              </Button>
            </footer>
          )}
        </>
      ) : (
        <div className="pad">
          <Waiting error={error} count={7} />
        </div>
      )}
    </Card>
  );
}
