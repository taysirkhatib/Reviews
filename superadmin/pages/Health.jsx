import { useEffect, useState } from "react";
import { useHealth } from "../lib/data";
import { ago, clock, when } from "../lib/days";
import { checkServices, SERVICES } from "../lib/services";
import { shopHref } from "../lib/route";
import { num, plural, size, sum } from "../lib/text";
import { TryAgain } from "../popups/Report";
import Chart from "../ui/Chart";
import { Figures, FigureShapes, VisBars, VisLogos } from "../ui/Figures";
import { Button, Card, Dot, Empty, Head, LinkButton, Mark, Pair, Waiting } from "../ui/Parts";
import { ShopLink } from "../ui/ShopLink";
import Table from "../ui/Table";

// SYSTEM HEALTH: do the services answer, did the nightly jobs run, and what failed
export default function Health({ shops }) {
  const { data, error } = useHealth();
  const [checks, setChecks] = useState({}); // { rating: { ok, ms, why }, … }; a missing one is still being asked
  const [checked, setChecked] = useState(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let on = true;
    setChecks({});
    checkServices(shops, (id, answer) => on && setChecks((old) => ({ ...old, [id]: answer }))).then(() => on && setChecked(new Date()));
    return () => (on = false);
  }, [turn]); // (not on every new list of shops)

  const bad = SERVICES.filter(([id]) => checks[id]?.ok === false);
  const done = SERVICES.every(([id]) => checks[id]);
  const header = (
    <Head
      title="System health"
      note={
        done && (
          <>
            {bad.length ? <Mark state="late">{bad.length === 1 ? `${bad[0][1]}: not working` : `${bad.length} services don't work`}</Mark> : <Mark state="active">All services work</Mark>}
            {checked && <span className="checked">Checked {ago(checked).toLowerCase()}</span>}
          </>
        )
      }
    >
      <Button kind="line" disabled={!done} onClick={() => setTurn(turn + 1)}>
        Check now
      </Button>
    </Head>
  );
  if (!data) {
    return (
      <>
        {header}
        {error ? <Waiting error={error} /> : <FigureShapes />}
      </>
    );
  }
  const { hours, open, last, jobs } = data;
  const failing = [...new Set(open.map((f) => f.shop))].map((id) => shops.find((s) => s.id === id)).filter(Boolean);
  const wrote = last.reports?.at ? plural(last.reports.n, "report") : "";
  return (
    <>
      {header}
      <Figures
        id="health"
        cells={[
          { name: "Reviews", value: num(sum(hours, ([, n]) => n)), note: "in the last 24 hours", icon: "star", vis: <VisBars values={hours.map(([, n]) => n)} />, main: true },
          { name: "To fix", value: num(open.length), note: open.length ? "failed and still open" : "Nothing is failing", icon: "alert", vis: <VisLogos shops={failing} /> },
          { name: "Last backup", value: jobs.backup.at ? when(jobs.backup.at) : "None yet", note: jobs.backup.bytes ? size(jobs.backup.bytes) : "Made tonight", href: "#/database", icon: "database" },
          { name: "Last AI reports", value: last.reports?.at ? when(last.reports.at) : "None yet", note: wrote, href: "#/ai", icon: "spark" },
        ]}
      />
      <div className="main-side">
        <Card className="flush" title="Services">
          <Table
            columns={[["Service"], ["Last used"], ["Answers in", "n"], ["Status", "state"]]}
            rows={SERVICES.map(([id, name, what]) => {
              const answer = checks[id];
              const used = { rating: last.review, database: data.now, signin: last.signin, ai: last.reports?.at, telegram: last.alert?.at }[id];
              return {
                key: id,
                cells: [
                  <Pair first={name} second={answer?.why ? <span className="bad">{answer.why}</span> : what} />,
                  used ? ago(used) : "–",
                  answer?.ok && answer.ms ? timeOf(answer.ms) : "–",
                  !answer ? <Mark state="setup">Asking</Mark> : answer.ok === null ? <Mark state="suspended">Not used yet</Mark> : <Mark state={answer.ok ? "active" : "late"}>{answer.ok ? "Working" : "Not working"}</Mark>,
                ],
              };
            })}
          />
        </Card>
        <Failures shops={shops} data={data} />
      </div>
      <div className="main-side">
        <Card title="Reviews by hour">
          <Chart label="Reviews by hour, last 24 hours" first="Hour" second="Reviews" points={hours.map(([at, n]) => ({ name: clock(at), v: n }))} read={(p) => plural(p.v, "review")} height={210} />
        </Card>
        <Jobs data={data} />
      </div>
    </>
  );
}
const timeOf = (ms) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);

// what failed: the open ones first, then the last ones that were solved
function Failures({ shops, data }) {
  const list = [...data.open, ...data.solved.map((f) => ({ ...f, solved: true }))];
  return (
    <Card
      className="flush"
      title={
        <>
          Failures {data.open.length > 0 && <em>{data.open.length}</em>}
        </>
      }
    >
      {list.length ? (
        <ul className="needs fails">
          {list.map((f, i) => {
            const shop = shops.find((s) => s.id === f.shop);
            const alert = f.type === "alert";
            return (
              <li key={i}>
                <Dot icon={alert ? "send" : f.type === "ai" ? "spark" : "database"} />
                <div>
                  <b>{f.what}</b>
                  <small>
                    {shop && (
                      <>
                        <ShopLink shop={shop} section={alert ? "alerts" : "reports"} />,{" "}
                      </>
                    )}
                    {when(f.at)}
                  </small>
                  {f.why && <small>{f.why}</small>}
                </div>
                {f.solved ? (
                  <Mark state="active">Solved</Mark>
                ) : alert ? (
                  <LinkButton kind="line small" need="full" href={shopHref(shop, "alerts")}>
                    Fix it<span className="sr">, {shop.name}</span>
                  </LinkButton>
                ) : (
                  <TryAgain shop={shop} />
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>Nothing failed so far.</Empty>
      )}
    </Card>
  );
}

function Jobs({ data }) {
  const { jobs, last, scheduled } = data;
  const rows = [
    ["Backup", "Every night", jobs.backup, jobs.backup.bytes ? `${size(jobs.backup.bytes)} saved` : ""],
    ["Delete old reviews", "Every night", jobs.old, jobs.old.n ? `${plural(jobs.old.n, "review")} deleted` : "Nothing to delete"],
    ["Erase deleted shops", "Every night", jobs.erase, jobs.erase.names.length ? jobs.erase.names.join(", ") : "Nothing to erase"],
    ["AI reports", "Mondays and the 1st, at 9:00", { ...jobs.reports, at: last.reports?.at }, last.reports?.n ? `Wrote ${plural(last.reports.n, "report")}` : ""],
  ];
  return (
    <Card className="flush" title="Nightly jobs">
      {!scheduled && <p className="note red">Not all of them are scheduled. Switch on pg_cron in Supabase, then run 007_superadmin_health.sql again.</p>}
      <Table
        columns={[["Job"], ["Last run"]]}
        rows={rows.map(([name, plan, job, result]) => ({
          key: name,
          cells: [<Pair first={name} second={plan} />, job.ok === false ? <Pair first={when(job.at)} second={<span className="bad">{job.why || "It failed"}</span>} /> : job.at ? <Pair first={when(job.at)} second={result} /> : "–"],
        }))}
      />
    </Card>
  );
}
