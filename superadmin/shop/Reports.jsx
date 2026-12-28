import { Fragment, useEffect, useRef } from "react";
import { nameParts } from "../../src/core/look";
import { printSheet } from "../../src/report/printSheet";
import ReportSheet from "../../src/report/ReportSheet";
import { refresh } from "../lib/ask";
import { paperVars } from "../lib/colours";
import { useReport, useReports } from "../lib/data";
import { dayOf, gap, today, when } from "../lib/days";
import { ERRORS } from "../lib/errors";
import { PREVIEW, usePick } from "../lib/picks";
import { lastPeriod, noReader, periodText, readerOf } from "../lib/reports";
import { shopHref } from "../lib/route";
import { branchName } from "../lib/shops";
import { paperOf, readShopLook } from "../lib/start";
import { ended } from "../lib/text";
import { AGAIN_DAYS, openMakeReport, openPreview, TryAgain } from "../popups/Report";
import Icon from "../ui/Icon";
import { Button, Card, IconButton, LinkButton, Mark, Waiting } from "../ui/Parts";
import { toast } from "../ui/Toast";
import { NoReviews, PartHead } from "./parts";

// REVIEWS > AI REPORTS: the ones this shop has, those of one time together, and the one that is open. The comments they were
// written from aren't shown here
const TITLES = { weekly: ["Week", "Weekly report"], monthly: ["Month", "Monthly report"] };
const LONG = 10 * 60000; // ms to wait for a report that was asked for
const keyOf = (r) => `${r.kind}|${r.from}|${r.branch || "all"}`;
const nameOf = (shop, r) => (r.branch ? branchName(shop, r.branch) : "Whole shop");

export default function Reports({ shop }) {
  const { data: reports, error } = useReports(shop);
  const [writing, write] = useWriting(shop, reports);
  const preview = PREVIEW.use();
  const cannot = !shop.ai.on || shop.status !== "active" || !shop.n;
  const made = (kind, branches) => {
    const [from, to] = lastPeriod(kind);
    write(branches.map((branch) => ({ kind, branch, from, to })));
  };
  return (
    <>
      <PartHead shop={shop} section="reports">
        <Button kind="line" icon="eye" need="full" disabled={cannot} onClick={() => openPreview(shop)}>
          Preview
        </Button>
        <Button kind="line" icon="plus" need="full" disabled={cannot} onClick={() => openMakeReport(shop, made)}>
          Make a report
        </Button>
      </PartHead>
      {preview?.shop === shop.id ? (
        <Preview shop={shop} preview={preview} />
      ) : !reports ? (
        <Card>
          <Waiting error={error} count={9} />
        </Card>
      ) : reports.length || writing.length ? (
        <List shop={shop} reports={reports} writing={writing} write={write} />
      ) : !shop.n ? (
        <NoReviews shop={shop} />
      ) : (
        <section className="card blank">
          <h2>{shop.ai.on ? "No reports yet" : "AI reports are off"}</h2>
          <p>{shop.ai.on ? "The first ones are written on Monday." : "Nothing is sent to OpenAI for this shop."}</p>
          {!shop.ai.on && (
            <LinkButton kind="line" need="full" href={shopHref(shop, "alerts")}>
              Switch them on
            </LinkButton>
          )}
        </section>
      )}
    </>
  );
}

// The reports that were asked for and aren't here yet: { kind, branch, from, to, was (when the one it replaces was made) }.
// Meanwhile the list is asked again every few seconds
function useWriting(shop, reports) {
  const [asked, setAsked] = usePick(`${shop.id}/writing`, { list: [], since: 0 });
  const madeAt = (r) => reports?.find((old) => keyOf(old) === keyOf(r))?.at || "";
  const left = asked.list.filter((r) => madeAt(r) === r.was);
  const many = asked.list.length;
  useEffect(() => {
    if (!many || !reports) return undefined;
    const done = () => setAsked({ list: [], since: 0 });
    if (!left.length) {
      const failed = reports.some((r) => r.error && asked.list.some((item) => keyOf(item) === keyOf(r)));
      toast(failed ? "A report wasn't written" : many > 1 ? "The reports are ready" : "The report is ready");
      return done();
    }
    const timer = setInterval(() => (Date.now() - asked.since > LONG ? done() : refresh()), 8000);
    return () => clearInterval(timer);
  }, [many, left.length, asked.since, Boolean(reports)]);
  const write = (list) => setAsked({ list: [...left.filter((r) => !list.some((item) => keyOf(item) === keyOf(r))), ...list.map((r) => ({ ...r, was: madeAt(r) }))], since: Date.now() });
  return [left, write];
}

function List({ shop, reports, writing, write }) {
  const [picked, setPicked] = usePick(`${shop.id}/report`, "");
  const [folds, setFolds] = usePick(`${shop.id}/folds`, {}); // the times that were opened or folded by hand
  const sheet = useRef(null);

  const place = (r) => (r.branch ? shop.branches.findIndex((b) => b.id === r.branch) + 1 || 999 : 0);
  const all = [...reports, ...writing.filter((r) => !reports.some((old) => keyOf(old) === keyOf(r)))]
    .map((r) => ({ ...r, key: keyOf(r), writing: writing.some((w) => keyOf(w) === keyOf(r)) }))
    .sort((a, b) => b.to.localeCompare(a.to) || a.kind.localeCompare(b.kind) || place(a) - place(b));
  const open = all.find((r) => r.key === picked) || all[0];
  const timeOf = (r) => `${r.kind}|${r.from}`;
  const times = [...new Set(all.map(timeOf))].map((time) => all.filter((r) => timeOf(r) === time));
  const oneEach = all.every((r) => r.branch === all[0].branch);

  function pick(key) {
    setPicked(key);
    // one under the other, the report starts below what is on screen
    if (window.innerWidth < 1280) requestAnimationFrame(() => sheet.current.scrollIntoView({ block: "start" }));
  }
  const flag = (r) => (r.writing ? <Mark state="soon">Being written</Mark> : r.error ? <Mark state="late">Failed</Mark> : null);
  const row = (r, name) => (
    <li key={r.key}>
      <button type="button" aria-pressed={r === open} onClick={() => pick(r.key)}>
        <b>{name}</b>
        {flag(r)}
      </button>
    </li>
  );

  return (
    <div className="side-main">
      <section className="card flush reports">
        {times.map((list, i) => {
          const [first] = list;
          const id = timeOf(first);
          const name = `${TITLES[first.kind][0]}: ${periodText(first.kind, first.from, first.to)}`;
          if (oneEach) return <ul key={id}>{row(first, name)}</ul>;
          const shown = folds[id] ?? (i === 0 || list.includes(open));
          const special = list.find((r) => r.writing || r.error);
          return (
            <Fragment key={id}>
              <button type="button" className="fold" aria-expanded={shown} onClick={() => setFolds({ ...folds, [id]: !shown })}>
                <Icon name="right" size={14} />
                <b>{name}</b>
                {shown || !special ? <small>{list.length}</small> : flag(special)}
              </button>
              {shown && <ul>{list.map((r) => row(r, nameOf(shop, r)))}</ul>}
            </Fragment>
          );
        })}
      </section>
      <div ref={sheet}>
        {open.writing ? (
          <section className="card sheet" aria-busy="true">
            <header>
              <h2>{nameOf(shop, open)}</h2>
              <Mark state="soon">Being written</Mark>
            </header>
            {Array.from({ length: 7 }, (_, i) => (
              <p key={i} className="sk" />
            ))}
          </section>
        ) : open.error ? (
          <section className="card blank">
            <h2>This report wasn&apos;t written</h2>
            <p>{open.error}</p>
            <p>{when(open.at)}</p>
            {gap(today(), dayOf(open.at)) < AGAIN_DAYS && shop.ai.on && shop.status === "active" && (
              <TryAgain shop={shop} kind="" asked={() => write(all.filter((r) => r.error && gap(today(), dayOf(r.at)) < AGAIN_DAYS).map(({ kind, branch, from, to }) => ({ kind, branch, from, to })))} />
            )}
          </section>
        ) : (
          <Sheet key={open.id} shop={shop} row={open} />
        )}
      </div>
    </div>
  );
}

// ── this week so far, only here (popups/Report.jsx) ──
function Preview({ shop, preview: { branch, data, at, problem } }) {
  const close = <IconButton icon="close" label="Close the preview" onClick={() => PREVIEW.set(null)} />;
  if (data) {
    const { period } = data.stats;
    return (
      <Paper shop={shop} branch={branch} label="Preview" acts={close} row={{ ...data, kind: "weekly", created_at: at, period_label: `${period.label.split(" – ")[0]} – today` }}>
        Only you see it.
      </Paper>
    );
  }
  return (
    <section className="card sheet" aria-busy={!problem}>
      <header>
        <div>
          <h2>Preview: {nameOf(shop, { branch })}</h2>
          <p>{problem ? <span className="bad">{problem}</span> : "Being written, ready in a minute or two."}</p>
        </div>
        <div className="acts">{close}</div>
      </header>
      {!problem && Array.from({ length: 7 }, (_, i) => <p key={i} className="sk" />)}
    </section>
  );
}

// ── one report ──
function Sheet({ shop, row }) {
  const { data, error } = useReport(row.id);
  if (!data) {
    return (
      <Card className="sheet">
        <Waiting error={error} count={9} />
      </Card>
    );
  }
  const reader = readerOf(shop, row.branch);
  return (
    <Paper shop={shop} branch={row.branch} row={{ ...data, period_label: data.label, created_at: data.at }}>
      <span className={reader ? "" : "bad"}>{reader ? `Read by ${ended(reader)}` : `Nobody at the shop can read it. ${noReader(row.branch)}.`}</span>
    </Paper>
  );
}

// The page the shop gets, in its own colours, and its PDF. What guests wrote isn't on it
function Paper({ shop, branch, row, label, acts, children }) {
  const page = useRef(null);
  const look = readShopLook(shop.slug, shop.look);
  const [name, mark] = nameParts(look.title || shop.name);
  const print = () => printSheet(page.current, `${label || TITLES[row.kind][1]} · ${nameOf(shop, { branch })} · ${row.period_label}`) || toast(ERRORS.popup);
  return (
    <section className="col report">
      <header>
        <p>{children} What guests wrote is hidden here.</p>
        <div className="acts">
          <Button kind="line small" icon="download" onClick={print}>
            Print / PDF
          </Button>
          {acts}
        </div>
      </header>
      <ReportSheet sheetRef={page} row={row} brand={{ name, mark }} scopeName={nameOf(shop, { branch })} label={label} style={paperVars(look, paperOf(shop.slug, look))} />
    </section>
  );
}
