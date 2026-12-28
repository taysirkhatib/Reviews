import { PICKS } from "../../src/core/orderTypes";
import { useDays, useShop, useSummary } from "../lib/data";
import { at, DAY_MONTH, inDays, show, today } from "../lib/days";
import { usePick } from "../lib/picks";
import { daysOf, rating, totalOf } from "../lib/shops";
import { readSettings } from "../lib/start";
import { num, percent, plural, sum } from "../lib/text";
import Chart from "../ui/Chart";
import { Figure, Figures, FigureShapes, VisBars, VisRing } from "../ui/Figures";
import { Seg } from "../ui/Form";
import { BarRows, Card, Change, Dot, Empty, Facts, Meter, starred, Waiting, Who } from "../ui/Parts";
import Table from "../ui/Table";
import { BranchPick, NoReviews, PartHead, useBranch, VisStars } from "./parts";

// REVIEWS > SUMMARY: how a shop or one of its branches does in a time, against the time before. Numbers only: what guests
// wrote stays with the shop
const TIMES = { 7: "7 days", 30: "30 days", 90: "3 months", 364: "12 months" };
const STEP = { 7: 1, 30: 1, 90: 7, 364: 28 }; // days in one point of the chart
const STEP_NAME = { 1: "by day", 7: "by week", 28: "by four weeks" };

export default function Summary({ shop }) {
  const [branch, setBranch] = useBranch(shop);
  const [time, setTime] = usePick(`${shop.id}/days`, 30);
  return (
    <>
      <PartHead shop={shop} section="summary">
        <BranchPick shop={shop} value={branch} onChange={setBranch} />
        <Seg label="Time" value={time} onChange={(days) => setTime(Number(days))} options={Object.entries(TIMES)} />
      </PartHead>
      {shop.n ? <Numbers shop={shop} branch={branch} setBranch={setBranch} time={time} /> : <NoReviews shop={shop} />}
    </>
  );
}

function Numbers({ shop, branch, setBranch, time }) {
  const days = useDays(shop);
  const about = useShop(shop);
  const more = useSummary(shop, inDays(1 - time), today(), branch);
  const error = days.error || about.error || more.error;
  if (!days.data || !about.data || !more.data) {
    return error ? (
      <Waiting error={error} />
    ) : (
      <>
        <FigureShapes />
        <Card>
          <Waiting count={8} />
        </Card>
      </>
    );
  }
  const { rows: list } = days.data;
  const { questions, reasons, types, lows, called } = more.data;
  const { questions: asked, order_types: kinds } = readSettings(shop.slug, about.data.settings);

  const rows = daysOf(list, branch, time);
  const now = totalOf(rows);
  const before = totalOf(daysOf(list, branch, time, time));
  const step = STEP[time];
  const points = [];
  for (let i = rows.length; i > 0; i -= step) {
    const part = rows.slice(Math.max(0, i - step), i);
    const all = totalOf(part);
    const last = show(part.at(-1).day, DAY_MONTH);
    points.unshift({
      key: part[0].day,
      name: step === 1 ? show(part[0].day, { weekday: "short", ...DAY_MONTH }) : `${show(part[0].day, DAY_MONTH)} to ${last}`,
      axis: last,
      v: all.avg,
      n: all.n,
      more: plural(all.n, "review"),
    });
  }

  const mean = (total, n) => (n ? total / n : null);
  const rated = asked.map((q) => {
    const [total, n, wasTotal, wasN] = questions[q.key] || [0, 0, 0, 0];
    return { q, avg: mean(total, n), was: mean(wasTotal, wasN) };
  });
  const inOrder = rated.filter((r) => r.avg !== null).sort((a, b) => b.avg - a.avg);
  const [best, weak] = [inOrder[0], inOrder.at(-1)];
  const nameOf = (q) => q.short || q.label;

  const byDay = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ d, n: sum(rows.filter((r) => at(r.day).getDay() === d), (r) => r.n) })).sort((a, b) => b.n - a.n)[0];
  const busiest = byDay.n > 0 && at(rows.find((r) => at(r.day).getDay() === byDay.d).day).toLocaleDateString("en-GB", { weekday: "long" });
  const inhouse = percent(types.inhouse + types.none, now.n);
  const picked = PICKS.filter(({ key }) => types[key] > 0); // what the guests of the takeaway / delivery code picked
  const why = reasons.slice(0, 6);
  const branches = shop.branches
    .map((b) => ({ b, now: totalOf(daysOf(list, b.id, time)), before: totalOf(daysOf(list, b.id, time, time)) }))
    .sort((x, y) => (y.now.avg || 0) - (x.now.avg || 0));
  const against = `vs the ${TIMES[time]} before`;

  return (
    <>
      <Figures
        id={`${shop.id}/summary`}
        cells={[
          {
            name: "Average",
            value: rating(now.avg),
            note: before.avg === null ? "Nothing to compare yet" : <><Change now={now.avg} before={before.avg} /> {against}</>,
            icon: "star",
            vis: <VisStars value={now.avg} />,
            main: true,
          },
          { name: "Reviews", value: num(now.n), note: before.n > 0 && <><Change now={(now.n / before.n) * 100 - 100} before={0} digits={0} suffix="%" /> {against}</>, icon: "chat", vis: <VisBars values={points.map((p) => p.n)} /> },
          { name: "Low reviews", value: now.n ? `${percent(now.low, now.n)}%` : "–", note: `${num(now.low)} with 1 or 2 stars`, icon: "alert", vis: <VisRing part={now.n ? now.low / now.n : 0} /> },
          { name: "Best question", value: best ? nameOf(best.q) : "–", note: weak && weak !== best && `Lowest: ${nameOf(weak.q)}, ${rating(weak.avg)}`, icon: "smile" },
        ]}
      />
      <div className="main-side">
        <Card title={`Average ${STEP_NAME[step]}`}>
          <Chart kind="line" points={points} min={1} max={5} ticks={[1, 2, 3, 4, 5]} height={220} label="Average over time" second="Average" read={(p) => `${p.v.toFixed(1)} stars`} />
        </Card>
        <Card title="Stars given">
          <StarBars stars={now.stars} />
          <Facts
            rows={[
              ["Busiest day", busiest],
              kinds.two && [kinds.inhouse, now.n > 0 && `${inhouse}%`],
              kinds.two && [kinds.takeaway, now.n > 0 && `${100 - inhouse}%`],
              ...(kinds.two ? picked.map(({ key, label }) => [`${label} only`, `${percent(types[key], now.n)}%`]) : []),
            ]}
          />
        </Card>
      </div>
      <div className="halves">
        <Card className="flush" title="Questions">
          <Table
            columns={[["Question"], ["Average", "n"], ["Change", "n"]]}
            rows={rated.map(({ q, avg, was }) => ({ key: q.key, cells: [<Who pic={<Dot icon={q.icon || "star"} />} first={q.label} />, avg === null ? "No reviews yet" : starred(avg), <Change now={avg} before={was} />] }))}
          />
        </Card>
        <Card className="flush" title="Branches">
          <Table
            className="thirds"
            columns={[["Branch"], ["Average", "n"], ["Reviews", "n"], ["Change", "n"]]}
            rows={branches.map(({ b, now: its, before: was }) => ({
              key: b.id,
              className: b.id === branch ? "on" : "",
              cells: [
                <button type="button" className="link" onClick={() => setBranch(b.id === branch ? "all" : b.id)}>
                  <b>{b.name}</b>
                </button>,
                starred(its.avg),
                num(its.n),
                <Change now={its.avg} before={was.avg} />,
              ],
            }))}
          />
        </Card>
      </div>
      <div className="main-side">
        <Card title="What was wrong">
          {why.length ? (
            <BarRows
              rows={why.map((r) => {
                const q = asked.find((item) => item.key === r.key);
                return {
                  id: `${r.key}|${r.text}`,
                  name: (
                    <>
                      {r.text} {q && <span className="soft">{nameOf(q)}</span>}
                    </>
                  ),
                  part: r.n / why[0].n,
                  value: num(r.n),
                };
              })}
            />
          ) : (
            <Empty>{lows ? "Nobody said what was wrong." : "No low reviews in this time."}</Empty>
          )}
        </Card>
        <Card title="Low reviews called back">
          {lows ? (
            <>
              <p className="big">
                <Figure value={`${percent(called, lows)}%`} />
                of {num(lows)}
              </p>
              <Meter part={called / lows} />
              <Facts
                rows={[
                  ["Called back", num(called)],
                  ["Still waiting", num(lows - called)],
                ]}
              />
            </>
          ) : (
            <Empty>No low reviews in this time.</Empty>
          )}
        </Card>
      </div>
    </>
  );
}

// how many reviews gave 5 stars, 4, … 1: `stars` from the lowest
export const StarBars = ({ stars }) => <BarRows rows={[5, 4, 3, 2, 1].map((s) => ({ id: s, name: `${s} ★`, part: stars[s - 1] / Math.max(...stars, 1), value: num(stars[s - 1]) }))} />;
