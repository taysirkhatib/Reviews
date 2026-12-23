import { useLayoutEffect, useState } from "react";
import { slugify } from "../src/admin/settings/lib/helpers";
import { saveQuestionSettings } from "../src/core/siteSettings";
import { addMonths, createShop, shopHost, slugProblem, today, updateShop, workIn } from "./lib/shops";
import { BUSINESS_TYPES, typeOf } from "./lib/types";
import { PlaceFields } from "./parts/Details";
import Look, { folderOf } from "./parts/Look";
import Branches from "./parts/Branches";
import Logins from "./parts/Logins";

const STEPS = [
  ["Shop", "Name, address, type"],
  ["Look", "Its folder"],
  ["Branches", "Names, links"],
  ["Logins", "Owner, branches"],
  ["Go live", "Paid until, check"],
];

// A NEW SHOP, step by step. The first step makes it ("setting up": no ratings yet, nobody signs in yet) with the
// questions of its business type; the others can be done now or later (#/new/<slug> carries on). It goes live only
// at the last step.
export default function NewShop({ shop, shops, reload }) {
  const [step, setStep] = useState(shop ? 1 : 0);

  useLayoutEffect(() => {
    if (shop) workIn(shop);
  }, [shop]);

  if (shop && shop.status !== "setup") {
    return (
      <p className="empty">
        {shop.name} is already live. <a href={`#/shop/${shop.slug}`}>Open it</a>
      </p>
    );
  }

  return (
    <>
      <a className="back" href="#/">
        ← {shop ? "All shops" : "Cancel"}
      </a>
      <header className="head">
        <div>
          <h1>{shop ? shop.name : "New shop"}</h1>
          <p>Five steps. The shop is kept as you go; it goes live only at the last one.</p>
        </div>
      </header>
      <ol className="steps" aria-label="Steps">
        {STEPS.map(([name, hint], i) => (
          <li key={name}>
            <button
              type="button"
              aria-current={step === i ? "step" : undefined}
              disabled={shop ? i === 0 : i > 0}
              onClick={() => setStep(i)}
            >
              <span className={i < step || (shop && i === 0) ? "num done" : "num"}>{i + 1}</span>
              <span>
                <b>{name}</b>
                <small>{hint}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>

      {!shop ? (
        <FirstStep shops={shops} reload={reload} />
      ) : (
        <>
          {step === 1 && (
            <div className="split">
              <div className="col wide">
                <section className="card">
                  <h2>2. Its look</h2>
                  <p>
                    {folderOf(shop.slug) === "_template"
                      ? "It opens with the neutral Rately look, and can go live like that."
                      : "Its folder is in: this is its look."}{" "}
                    Its own look lives in its folder: <code>npm run new-shop {shop.slug}</code>, then its colours, fonts and
                    name in the files (tenants/README.md), <code>npm run build {shop.slug}</code> and upload{" "}
                    <code>dist/{shop.slug}/</code>.
                  </p>
                </section>
              </div>
              <div className="col side">
                <Look shop={shop} />
              </div>
            </div>
          )}
          {step === 2 && <Branches shop={shop} onChange={reload} />}
          {step === 3 && <Logins shop={shop} onChange={reload} />}
          {step === 4 && <GoLive shop={shop} reload={reload} />}
          {step < 4 && (
            <div className="row end">
              <button type="button" className="btn" onClick={() => setStep(step + 1)}>
                Next: {STEPS[step + 1][0]} →
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

function FirstStep({ shops, reload }) {
  const [form, setForm] = useState({ name: "", slug: "", business_type: "coffee", country_code: "961", time_zone: "Asia/Beirut" });
  const [slugTyped, setSlugTyped] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const problem = !form.name.trim() ? "Type the shop's name." : slugProblem(form.slug, shops);
  const questions = typeOf(form.business_type).questions;

  async function create(event) {
    event.preventDefault();
    if (problem || busy) return;
    setBusy(true);
    const { shop, error } = await createShop({ ...form, name: form.name.trim() });
    if (error) {
      setBusy(false);
      return setMessage(error.code === "23505" ? "Another shop has this address." : error.message);
    }
    const saved = questions ? await saveQuestionSettings(questions) : {};
    await reload();
    if (saved.error) {
      setBusy(false);
      return setMessage(`${shop.name} is made, but its questions weren't saved (${saved.error.message}). Set them in its Settings.`);
    }
    window.location.hash = `#/new/${shop.slug}`;
  }

  return (
    <div className="split">
      <form className="card wide" onSubmit={create} aria-labelledby="s1-h">
        <h2 id="s1-h">1. The shop</h2>
        <div className="grid2">
          <label className="field">
            Shop name
            <input
              autoFocus
              maxLength={80}
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value, slug: slugTyped ? form.slug : slugify(e.target.value).slice(0, 40) })
              }
            />
          </label>
          <label className="field">
            Address
            <span className="addr">
              <input
                aria-label="Address name"
                value={form.slug}
                onChange={(e) => {
                  setSlugTyped(true);
                  setForm({ ...form, slug: e.target.value.toLowerCase() });
                }}
              />
              <span>{shopHost("")}</span>
            </span>
            {form.slug && <small className={slugProblem(form.slug, shops) ? "bad" : "good"}>{slugProblem(form.slug, shops) || "✓ Free to use"}</small>}
          </label>
        </div>
        <fieldset className="types">
          <legend>Business type: it picks the starting questions</legend>
          {BUSINESS_TYPES.map((type) => (
            <button
              key={type.id}
              type="button"
              aria-pressed={form.business_type === type.id}
              onClick={() => setForm({ ...form, business_type: type.id })}
            >
              <b>{type.name}</b>
              <small>{type.questions ? type.questions.map((q) => q.short).join(" · ") : "The questions of its folder"}</small>
            </button>
          ))}
        </fieldset>
        <div className="grid2">
          <PlaceFields value={form} onChange={(changes) => setForm({ ...form, ...changes })} />
        </div>
        <div className="row end">
          <span className="muted">{form.name && problem}</span>
          <button className="btn" disabled={busy || Boolean(problem)}>
            {busy ? "Making it…" : "Make the shop →"}
          </button>
        </div>
        <p className="msg error" role="status">
          {message}
        </p>
      </form>
      <aside className="col side" aria-label="Rating page preview">
        <div className="preview">
          <span className="preview-name">{form.name.trim().toUpperCase() || "SHOP NAME"}</span>
          <span className="preview-script">Your opinion matters!</span>
          {(questions || BUSINESS_TYPES[0].questions.map((q, i) => (i === 2 ? { ...q, label: "Quality" } : q))).map((q) => (
            <span key={q.key} className="preview-q">
              {q.label}
              <span aria-hidden="true">★★★★★</span>
            </span>
          ))}
          <span className="preview-send">SEND MY RATING</span>
        </div>
        <p className="muted">The Rately look until it has its own. The owner can reword the questions later in Settings.</p>
      </aside>
    </div>
  );
}

function GoLive({ shop, reload }) {
  const [until, setUntil] = useState(addMonths(today(), 1));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const checks = [
    [shop.branches > 0, `${shop.branches} branch${shop.branches === 1 ? "" : "es"} taking ratings`],
    [shop.owners > 0, shop.owners ? "Owner login made" : "No owner login yet (step 4)"],
    [folderOf(shop.slug) !== "_template", folderOf(shop.slug) === "_template" ? "Rately look for now (its folder can come later)" : "Its own look"],
  ];

  async function goLive() {
    setBusy(true);
    const { error } = await updateShop(shop.id, { status: "active", paid_until: until || null });
    setBusy(false);
    if (error) return setMessage(error.message);
    await reload();
    window.location.hash = `#/shop/${shop.slug}`;
  }

  return (
    <section className="card" aria-labelledby="s5-h">
      <h2 id="s5-h">5. Go live</h2>
      <ul className="checks">
        {checks.map(([ok, text]) => (
          <li key={text} className={ok ? "ok" : undefined}>
            {ok ? "✓" : "•"} {text}
          </li>
        ))}
      </ul>
      <label className="field inline">
        Paid until
        <input type="date" value={until} min={today()} onChange={(e) => setUntil(e.target.value)} />
      </label>
      <p className="muted">Record the payment itself on the shop&apos;s page (Billing) once it comes in.</p>
      <div className="row">
        <button type="button" className="btn" disabled={busy || !shop.branches} onClick={goLive}>
          {busy ? "Going live…" : `Put ${shop.name} live`}
        </button>
      </div>
      <p className="msg error" role="status">
        {message}
      </p>
    </section>
  );
}
