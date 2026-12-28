import { SUBTITLE_MAX } from "../../src/core/look";
import { COUNTRY_CHOICES, kindsFor, METHODS, TYPE_CHOICES, zoneChoices, zoneOf } from "../lib/choices";
import { today } from "../lib/days";
import { MESSAGES } from "../lib/messages";
import { branchCount, codesOf, hostOf, linkOf, ROOT, turnPrice, typeName } from "../lib/shops";
import { originalQuestions, ownDesign, readSettings } from "../lib/start";
import { linkName, num, usd } from "../lib/text";
import { PasswordBox, Username } from "../popups/parts";
import { ColourSets, DarkLight, Lettering, LogoButtons } from "../shop/lookParts";
import { Phone, RatingPage } from "../shop/Preview";
import { Field, Group, Input, Seg } from "../ui/Form";
import { Button, Card, Facts, IconButton } from "../ui/Parts";
import Qr from "../ui/Qr";
import Select from "../ui/Select";
import { addressProblem, BRANCHES_MAX, firstAmount, lookNow, newBranch, otherCodes, paidOn, paidUntil, usernamesIn, withName } from "./form";

// WHAT IS IN EACH STEP OF A NEW SHOP, and what stands beside it. Each gets { form, set, … } from NewShop.jsx
export function ShopStep({ form, set, shops, id }) {
  const bad = addressProblem(form.slug, shops, id);
  return (
    <>
      <div className="grid2">
        <Field label="Shop name">
          <Input autoComplete="off" maxLength={80} value={form.name} onChange={(name) => set(withName(form, name))} />
        </Field>
        <Field label="Address" note={form.slug && <small className={bad ? "bad" : "good"}>{bad || "Free to use"}</small>}>
          <span className="pre after">
            <Input autoComplete="off" spellCheck="false" maxLength={40} value={form.slug} onChange={(slug) => set({ slug: slug.toLowerCase(), slugTyped: slug !== "" })} />
            <i>.{ROOT}</i>
          </span>
        </Field>
      </div>
      <Group label="Business type">
        <Seg label="Business type" value={form.type} onChange={(type) => set({ type, kinds: kindsFor(type) })} options={TYPE_CHOICES} />
      </Group>
      <div className="grid2">
        <Field label="Country">
          <Select value={form.country} onChange={(country) => set({ country, zone: zoneOf(country) })} options={COUNTRY_CHOICES} />
        </Field>
        <Field label="Time zone">
          <Select value={form.zone} onChange={(zone) => set({ zone })} options={zoneChoices(form.zone)} />
        </Field>
        <Field label="Owner's name">
          <Input autoComplete="off" maxLength={60} value={form.owner} onChange={(owner) => set({ owner })} />
        </Field>
        <Field label="Owner's WhatsApp">
          <span className="pre">
            <i>+{form.country}</i>
            <Input inputMode="tel" autoComplete="off" maxLength={16} value={form.phone} onChange={(phone) => set({ phone })} />
          </span>
        </Field>
      </div>
    </>
  );
}

export function LookStep({ form: { look, name, slug }, set }) {
  const change = (more) => set((old) => ({ look: { ...lookNow(old), ...more } }));
  const own = ownDesign(slug);
  return (
    <>
      <h3>Colours</h3>
      {!own && <ColourSets look={look} onPick={(colours) => change({ ...colours, mode: "" })} />}
      <DarkLight look={look} own={own} onPick={change} />
      <h3>Logo and name</h3>
      <LogoButtons look={look} onPick={change} />
      <Field label="Small line under the name">
        <Input maxLength={SUBTITLE_MAX} value={look.subtitle} onChange={(subtitle) => change({ subtitle })} />
      </Field>
      <Lettering look={look} name={name || "Shop name"} onPick={change} />
    </>
  );
}

const linkText = (form, i) => linkOf(form, { main: !i, code: form.branches[i].code || "…" }).slice(8).replace(/\/$/, "");
export function BranchesStep({ form, set }) {
  const { branches, kinds } = form;
  const change = (i, more) => set({ branches: branches.map((b, k) => (k === i ? { ...b, ...more } : b)) });
  return (
    <>
      <ul className="wiz-list">
        {branches.map((b, i) => (
          <li key={i}>
            <Field label={i ? "Branch" : "Main branch"}>
              <Input
                autoFocus={i > 0 && !b.name}
                maxLength={60}
                value={b.name}
                onChange={(name) => change(i, { name, ...(i > 0 && !b.codeTyped && { code: name.trim() ? linkName(name, otherCodes(form, i)) : "" }) })}
              />
            </Field>
            {i > 0 && (
              <>
                <Field label="Link name">
                  <Input autoComplete="off" spellCheck="false" maxLength={40} value={b.code} onChange={(code) => change(i, { code: code.toLowerCase(), codeTyped: code !== "" })} />
                </Field>
                <IconButton icon="trash" label={`Remove ${b.name || "this branch"}`} onClick={() => set({ branches: branches.filter((_, k) => k !== i) })} />
              </>
            )}
            <small>{linkText(form, i)}</small>
          </li>
        ))}
      </ul>
      <p>
        <Button kind="line" icon="plus" disabled={branches.length >= BRANCHES_MAX} onClick={() => set({ branches: [...branches, newBranch()] })}>
          Add a branch
        </Button>
      </p>
      <Group label="QR codes for each branch">
        <Seg
          label="QR codes for each branch"
          value={kinds.two}
          onChange={(two) => set({ kinds: { ...kinds, two } })}
          options={[
            [false, "One"],
            [true, `Two: ${kinds.inhouse.toLowerCase()}, ${kinds.takeaway.toLowerCase()}`],
          ]}
        />
      </Group>
    </>
  );
}

export function LoginsStep({ form, set, password, setPassword, theirs, setTheirs }) {
  return (
    <>
      <h3>Owner</h3>
      <div className="grid2">
        <Username value={form.username} onChange={(username) => set({ username })} />
        <PasswordBox value={password} onChange={setPassword} />
      </div>
      <h3>Branch managers</h3>
      {form.branches.map((b, i) => {
        const code = i ? b.code : "main";
        return (
          <div key={i} className="grid2">
            <Username
              label={b.name || "Branch"}
              placeholder="Username, if it needs a login"
              value={b.username}
              onChange={(username) => set({ branches: form.branches.map((other, k) => (k === i ? { ...other, username } : other)) })}
            />
            {b.username ? <PasswordBox value={theirs[code] || ""} onChange={(v) => setTheirs({ ...theirs, [code]: v })} /> : <span />}
          </div>
        );
      })}
    </>
  );
}

export const PayStep = ({ form, set }) => (
  <>
    <div className="grid2">
      <Field label="For each branch, in dollars">
        <Input type="number" min="0.01" step="any" inputMode="decimal" value={form.price} onChange={(price) => set({ price })} />
      </Field>
      <Group label="Paid every">
        <Seg
          label="Paid every"
          value={form.period}
          onChange={(period) => period !== form.period && set({ period, price: form.price && String(turnPrice(Number(form.price) || 0, period)), until: "" })}
          options={[
            ["month", "Month"],
            ["year", "Year"],
          ]}
        />
      </Group>
    </div>
    <p>
      <b>
        First payment: {usd(firstAmount(form))} for {branchCount(form.branches.length)}.
      </b>
    </p>
    <div className="grid2">
      <Field label="Paid on">
        <Input type="date" max={today()} value={paidOn(form)} onChange={(on) => set({ on })} />
      </Field>
      <Field label="How">
        <Select value={form.method} onChange={(method) => set({ method })} options={Object.entries(METHODS)} />
      </Field>
      <Field label="Paid until">
        <Input type="date" value={paidUntil(form)} onChange={(until) => set({ until })} />
      </Field>
    </div>
  </>
);

// ── beside the step ──
export function PageSide({ form }) {
  const settings = { ...readSettings(form.slug, {}), look: form.look, questions: originalQuestions(form) };
  return (
    <Card className="preview-card" title="Preview">
      <Phone look={form.look} effect={settings.effect} slug={form.slug} label="Its rating page">
        <RatingPage settings={settings} name={form.name} />
      </Phone>
    </Card>
  );
}
export function CodesSide({ form }) {
  const i = form.branches.length - 1;
  const last = form.branches[i];
  return (
    <Card className="preview-card" title="QR codes">
      <div className="qr-side">
        <b>{last.name || "New branch"}</b>
        {codesOf(form.kinds).map(([type, name]) => (
          <figure key={type}>
            <Qr text={linkOf(form, { main: !i, code: last.code || "new" }, type)} />
            {type && <figcaption>{name}</figcaption>}
          </figure>
        ))}
      </div>
    </Card>
  );
}
export const LoginSide = ({ form, password, managers }) => (
  <Card className="preview-card" title="To send the owner">
    <pre>{MESSAGES.login(form, "en", form.username || "…", password || "…", managers.map((m) => ({ ...m, password: m.password || "…" })))}</pre>
  </Card>
);
export const ReadySide = ({ form }) => (
  <Card className="preview-card" title="Ready to go live">
    <Facts
      rows={[
        ["Shop", form.name],
        ["Address", hostOf(form)],
        ["Type", typeName(form)],
        ["Branches", num(form.branches.length)],
        ["QR codes", num(form.branches.length * codesOf(form.kinds).length)],
        ["Logins", num(usernamesIn(form).length)],
      ]}
    />
  </Card>
);
