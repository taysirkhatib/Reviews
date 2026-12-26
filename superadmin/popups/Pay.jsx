import { useState } from "react";
import { change } from "../lib/ask";
import { METHODS } from "../lib/choices";
import { usePayments } from "../lib/data";
import { show, today } from "../lib/days";
import { amountDue, lateText, paidFrom, payUntil, perWhat, stateOf, timesDue } from "../lib/shops";
import { plural, usd } from "../lib/text";
import { Field, Input, Toggle } from "../ui/Form";
import { confirm, openPopup, Popup, useClose, useWork } from "../ui/Popup";
import Select from "../ui/Select";
import { toast } from "../ui/Toast";
import { say } from "./Message";

// A PAYMENT: a new one of a shop (it says how much and until when; both can be changed), or a change of an old one
export const openPay = (shop, payment) => openPopup(<Pay shop={shop} payment={payment} />);
const TIMES = { month: [1, 2, 3, 4, 5, 6, 9, 12], year: [1, 2, 3] };

function Pay({ shop, payment }) {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const last = usePayments().data?.find((p) => p.shop === shop.id);
  const off = shop.status === "suspended" && !payment;
  const due = (times) => ({ times, amount: String(amountDue(shop) * times), until: payUntil(shop, times) });
  const [form, setForm] = useState(() =>
    payment ? { ...payment, amount: String(payment.amount), note: payment.note || "" } : { ...due(timesDue(shop)), on: today(), method: "", note: "", back: off }
  );
  const set = (part) => (value) => setForm((old) => ({ ...old, [part]: value }));
  const { times, amount, on, until, note, back } = form;
  const method = form.method || last?.method || "cash";
  const what = perWhat(shop);
  const missing = !(Number(amount) > 0) || !on || !until || until < on || on > today();

  const save = () =>
    run(async () => {
      const paid = { id: payment?.id || null, on, method, amount: Number(amount), until, note: note.trim() };
      const { error } = await change("superadmin_save_payment", { shop: shop.id, payment: paid, turn_on: Boolean(back) });
      if (error) return error;
      toast(payment ? "Payment changed" : "Payment saved");
      if (payment) close();
      else say("receipt", "Send the receipt", shop, paid);
    });

  return (
    <Popup
      title={payment ? "Change the payment" : off ? `Turn ${shop.name} back on` : `Payment from ${shop.name}`}
      yes={payment ? "Save" : back ? "Save and turn on" : "Save payment"}
      off={busy || missing}
      why={problem || (!payment && until && until <= today() ? "It would still be late" : "")}
      onSubmit={save}
    >
      {!payment && (
        <>
          <p>
            {!shop.until ? (
              `Nothing is paid yet. The first ${what} starts today.`
            ) : off && paidFrom(shop) === today() ? (
              `It was paid until ${show(shop.until)}. The new ${what} starts today.`
            ) : stateOf(shop) === "late" ? (
              <>
                Paid until {show(shop.until)}, <span className="bad">{lateText(shop)}</span>. The new {what} starts from that day.
              </>
            ) : (
              `Paid until ${show(shop.until)}.`
            )}
          </p>
          <Field label="Pays for">
            <Select
              value={times}
              onChange={(n) => setForm((old) => ({ ...old, ...due(n) }))}
              options={[...new Set([...TIMES[shop.period], times])].sort((a, b) => a - b).map((n) => [n, `${plural(n, what)}, until ${show(payUntil(shop, n))}`])}
            />
          </Field>
        </>
      )}
      <div className="grid2">
        <Field label="Amount, in dollars">
          <Input type="number" min="0" step="any" inputMode="decimal" value={amount} onChange={set("amount")} />
        </Field>
        <Field label="How">
          <Select value={method} onChange={set("method")} options={Object.entries(METHODS)} />
        </Field>
        <Field label="Paid on">
          <Input type="date" max={today()} value={on} onChange={set("on")} />
        </Field>
        <Field label="Paid until">
          <Input type="date" value={until} onChange={set("until")} />
        </Field>
      </div>
      <Field label="Note">
        <Input maxLength={300} value={note} onChange={set("note")} />
      </Field>
      {off && <Toggle on={back} onChange={set("back")} title="Turn the shop back on" />}
    </Popup>
  );
}

export const askDeletePayment = (payment) =>
  confirm({
    title: "Delete this payment?",
    text: `${usd(payment.amount)} from ${show(payment.on)}. The paid-until date goes back to the payment before it.`,
    yes: "Delete payment",
    red: true,
    work: async () => (await change("superadmin_delete_payment", { payment: payment.id })).error,
    done: "Payment deleted",
  });
