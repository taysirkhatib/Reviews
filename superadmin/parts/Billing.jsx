import { useEffect, useState } from "react";
import { addMonths, daysLate, formatDay, listPayments, recordPayment, stateOf, today } from "../lib/shops";

const METHODS = { cash: "Cash", whish: "Whish", omt: "OMT", bank: "Bank transfer", card: "Card", other: "Other" };

// A SHOP'S BILLING: paid until, the payments recorded so far, and a new one (it moves "paid until" forward).
export default function Billing({ shop, onChange }) {
  const [payments, setPayments] = useState(null);
  const [form, setForm] = useState(null); // { day, method, amount, until, note }
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listPayments(shop.id).then(({ data, error }) => (error ? setMessage(error.message) : setPayments(data)));
  }, [shop.id]);

  const start = () => {
    const from = shop.paid_until && shop.paid_until > today() ? shop.paid_until : today();
    setForm({ day: today(), method: "cash", amount: "", until: addMonths(from, 1), note: "" });
  };

  async function save(event) {
    event.preventDefault();
    if (busy || !form.day || !form.until) return;
    setBusy(true);
    const { data, error } = await recordPayment({
      shopId: shop.id,
      ...form,
      amount: form.amount === "" ? null : Number(form.amount),
    });
    setBusy(false);
    if (error) return setMessage(error.message);
    setPayments((list) => [data, ...(list || [])].sort((a, b) => b.paid_on.localeCompare(a.paid_on)));
    setForm(null);
    setMessage("");
    onChange?.();
  }

  const due = stateOf(shop) === "due";
  return (
    <section className="card" aria-labelledby="bi-h">
      <h2 id="bi-h">Billing</h2>
      <div className={due ? "paid late" : "paid"}>
        <span>Paid until</span>
        <b>{shop.paid_until ? formatDay(shop.paid_until) : "Not billed yet"}</b>
        {due && <small>{daysLate(shop)} days late</small>}
      </div>
      {payments?.length > 0 && (
        <ol className="payments">
          {payments.map((p) => (
            <li key={p.id}>
              <span>
                {formatDay(p.paid_on)} · {METHODS[p.method]}
                {p.amount !== null && ` · $${p.amount}`}
                {p.note && <small>{p.note}</small>}
              </span>
              <span className="muted">to {formatDay(p.until)}</span>
            </li>
          ))}
        </ol>
      )}
      {form ? (
        <form className="inline-form" onSubmit={save}>
          <label className="field">
            Paid on
            <input type="date" value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} />
          </label>
          <label className="field">
            How
            <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
              {Object.entries(METHODS).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Amount (USD, optional)
            <input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </label>
          <label className="field">
            Paid until
            <input type="date" value={form.until} min={form.day} onChange={(e) => setForm({ ...form, until: e.target.value })} />
          </label>
          <label className="field full">
            Note (optional)
            <input maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </label>
          <div className="row">
            <button className="btn small" disabled={busy || !form.day || !form.until || form.until < form.day}>
              Save payment
            </button>
            <button type="button" className="btn small ghost" onClick={() => setForm(null)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn small" onClick={start}>
          Record payment
        </button>
      )}
      <p className="msg error" role="status">
        {message}
      </p>
    </section>
  );
}
