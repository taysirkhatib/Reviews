import { useEffect, useRef, useState } from "react";
import { loginEmail } from "../../src/core/usernames";
import { ask, call } from "../lib/api";
import { change, refresh } from "../lib/ask";
import { sendLogo } from "../lib/logo";
import { go, guard, shopHref } from "../lib/route";
import { same } from "../lib/text";
import { askDropSetup } from "../pages/Shops";
import { say } from "../popups/Message";
import { Back } from "../shop/parts";
import Elsewhere from "../ui/Elsewhere";
import Icon from "../ui/Icon";
import { Button, Card, Head, LinkButton, Mark } from "../ui/Parts";
import { confirm, openPopup, Popup, useWork } from "../ui/Popup";
import { toast } from "../ui/Toast";
import { addressProblem, buildArgs, firstPayment, lookNow, readForm, stepProblem, STEPS } from "./form";
import { BranchesStep, CodesSide, LoginSide, LoginsStep, LookStep, PageSide, PayStep, ReadySide, ShopStep } from "./steps";

// A NEW SHOP, step by step. From its first step on it is kept in the list of shops, in setup, so a half-made one isn't lost.
// Its address in this site follows the one it gets: #/new, then #/new/<shop>.
export default function NewShop({ shops, slug }) {
  // (a ref: the address changes while the steps stay open, and only another shop starts them again)
  const open = useRef({ slug: null, n: 0 });
  if (open.current.slug !== slug) open.current = { slug, n: open.current.n + 1, shop: shops.find((s) => s.slug === slug), made: false };
  const { n, shop, made } = open.current; // made: these steps put it in the list themselves
  if (slug && !made && shop?.status !== "setup") return <Elsewhere to={shop ? shopHref(shop) : "#/shops"} />;
  function moved(to) {
    Object.assign(open.current, { slug: to, made: true });
    go(`#/new/${to}`, { replace: true });
  }
  return <Steps key={n} shop={shop} shops={shops} moved={moved} />;
}

function Steps({ shop, shops, moved }) {
  const [form, setForm] = useState(() => readForm(shop, shops));
  const [kept, setKept] = useState(form); // as the database has it
  const [id, setId] = useState(shop?.id || null);
  // the passwords aren't kept with the rest: they show in the message to the owner, and later in Logins. The managers' by their branch's
  // link name, so removing a branch never gives its password to another one
  const [password, setPassword] = useState("");
  const [theirs, setTheirs] = useState({});
  const { busy, problem, run } = useWork();

  const { step } = form;
  const name = form.name.trim();
  const managers = form.branches
    .map((b, i) => ({ branch: b.name.trim(), code: i ? b.code : "main", username: b.username }))
    .filter((m) => m.username)
    .map((m) => ({ ...m, password: theirs[m.code] || "" }));
  const problems = STEPS.map((_, i) => stepProblem(i, form, { shops, id, password, managers }));
  const last = step === STEPS.length - 1;
  const bad = problems[step] || (last && problems.find(Boolean));
  const canKeep = Boolean(name) && !addressProblem(form.slug, shops, id);
  const set = (more) => setForm((old) => ({ ...old, ...(typeof more === "function" ? more(old) : more) }));

  // puts it in the list, or changes it there. Answers what went wrong
  async function keep(next) {
    const look = next.look ? await sendLogo(id, next.look) : { data: null };
    if (look.error) return look.error;
    const made = { ...next, look: look.data };
    const { data, error } = await change("superadmin_keep_shop", { typed: made, shop: id });
    if (error) return error;
    setForm(made);
    setKept(made);
    setId(data.id);
    moved(data.slug);
    return "";
  }
  const goTo = (to) =>
    run(async () => {
      const wrong = await keep({ ...form, step: to });
      if (!wrong) window.scrollTo({ top: 0, behavior: "instant" });
      return wrong;
    });
  const later = () =>
    run(async () => {
      const wrong = await keep(form);
      if (wrong) return wrong;
      guard.ask = null;
      go("#/shops");
      toast(`${name} is kept in setup`);
    });

  // leaving with something typed: a shop that is in setup keeps it, a new one asks
  const dirty = !same(form, kept);
  useEffect(() => {
    if (!dirty) return undefined;
    const leaving = async (leave) => {
      if (!id) return openPopup(<KeepNew name={name} can={canKeep} keep={() => keep(form)} leave={leave} />);
      if (canKeep && !(await keep(form))) {
        leave();
        return toast(`${name} is kept in setup`);
      }
      return confirm({ title: "Leave without saving?", text: "Your last changes can't be kept.", yes: "Leave", no: "Stay", red: true, work: leave });
    };
    guard.ask = leaving;
    return () => {
      if (guard.ask === leaving) guard.ask = null;
    };
  });

  const putLive = () =>
    run(async () => {
      const wrong = await keep(form);
      if (wrong) return wrong;
      // (an earlier try may have stopped half-way: the logins it made are made again)
      const list = await call("superadmin_shops");
      if (list.error) return list.error;
      const login = async (body) => (await ask("admin-accounts", { shop: id, ...body })).error;
      for (const old of list.data.find((s) => s.id === id)?.logins || []) {
        const error = await login({ action: "delete", id: old.id });
        if (error) return error;
      }
      const built = await call("superadmin_build_shop", { shop: id, ...buildArgs(form) });
      if (built.error) return built.error;
      const email = (username) => loginEmail(username, form.slug);
      const refused =
        (await login({ action: "create", email: email(form.username), password, role: "owner", branch: null })) ||
        (await managers.reduce(
          async (before, m) => (await before) || login({ action: "create", email: email(m.username), password: m.password, role: "branch", branch: built.data.find((b) => b.code === m.code).id }),
          ""
        ));
      if (refused) return refused;
      const { error } = await call("superadmin_go_live", { shop: id, payment: firstPayment(form) });
      if (error) return error;
      guard.ask = null;
      await refresh();
      go(shopHref(form), { replace: true });
      say("login", `${name} is live`, { ...form, id, name, speaks: "en" }, form.username, password, managers);
    });

  const parts = { form: { ...form, look: lookNow(form) }, set, shops, id, password, setPassword, theirs, setTheirs, managers };
  const [Step, Side] = [
    [ShopStep, PageSide],
    [LookStep, PageSide],
    [BranchesStep, CodesSide],
    [LoginsStep, LoginSide],
    [PayStep, ReadySide],
  ][step];
  return (
    <>
      <div className="shop-head">
        <Back />
        <Head title={(id && name) || "New shop"} note={id && <Mark state="setup" />}>
          {id && (
            <Button
              kind="line danger"
              onClick={() =>
                askDropSetup({ id, name: name || "this shop" }, () => {
                  guard.ask = null;
                  go("#/shops");
                })
              }
            >
              Delete
            </Button>
          )}
        </Head>
        <ol className="steps">
          {STEPS.map(([title], i) => (
            <li key={title}>
              <button type="button" aria-current={i === step ? "step" : undefined} disabled={busy || (i > step && problems.slice(0, i).some(Boolean))} onClick={() => i !== step && goTo(i)}>
                <span>{i < step ? <Icon name="check" size={14} /> : i + 1}</span>
                {title}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="editor">
        <Card className="step-card" title={STEPS[step][1]}>
          <Step {...parts} />
          <div className="wiz-foot">
            {step > 0 && (
              <Button kind="line" disabled={busy || !canKeep} onClick={() => goTo(step - 1)}>
                Back
              </Button>
            )}
            {id ? (
              <Button kind="line" disabled={busy || !canKeep} onClick={later}>
                Finish later
              </Button>
            ) : (
              <LinkButton kind="line" href="#/shops">
                Cancel
              </LinkButton>
            )}
            <span className={problem ? "why bad" : "why"} role={problem ? "alert" : undefined}>
              {problem || bad}
            </span>
            <Button disabled={busy || Boolean(bad)} onClick={last ? putLive : () => goTo(step + 1)}>
              {last ? "Put it live" : `Next: ${STEPS[step + 1][0].toLowerCase()}`}
            </Button>
          </div>
        </Card>
        <aside className={step === 1 ? "preview" : "preview last"}>
          <Side {...parts} />
        </aside>
      </div>
    </>
  );
}

function KeepNew({ name, can, keep, leave }) {
  const { busy, problem, run } = useWork();
  const save = () =>
    run(async () => {
      const wrong = await keep();
      if (wrong) return wrong;
      leave();
      toast(`${name} is kept in setup`);
    });
  return (
    <Popup
      title="Keep this shop for later?"
      no="Stay"
      yes={can && "Keep for later"}
      off={busy}
      why={problem}
      onSubmit={save}
      buttons={
        <Button kind="line danger" onClick={leave}>
          Throw it away
        </Button>
      }
    >
      <p>{can ? `${name} would wait in the Shops list, in setup.` : "It needs a name and a free address before it can be kept."}</p>
    </Popup>
  );
}
