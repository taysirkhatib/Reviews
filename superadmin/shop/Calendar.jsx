import { useDays } from "../lib/data";
import { addMonths, at, DAY_MONTH, gap, lastDay, monthName, monthOf, show, today } from "../lib/days";
import { usePick } from "../lib/picks";
import { averageOf, daysOf, rating } from "../lib/shops";
import { plural } from "../lib/text";
import { Figure } from "../ui/Figures";
import { Card, Empty, Facts, IconButton, StarRow, Waiting } from "../ui/Parts";
import { BranchPick, NoReviews, PartHead, useBranch } from "./parts";
import { StarBars } from "./Summary";

// REVIEWS > CALENDAR: a month, day by day; the darker a day, the better its average
export default function Calendar({ shop }) {
  const [branch, setBranch] = useBranch(shop);
  return (
    <>
      <PartHead shop={shop} section="calendar">
        <BranchPick shop={shop} value={branch} onChange={setBranch} />
      </PartHead>
      {shop.n ? <Month shop={shop} branch={branch} /> : <NoReviews shop={shop} />}
    </>
  );
}

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function Month({ shop, branch }) {
  const { data, error } = useDays(shop);
  const now = monthOf(today());
  const [month, setMonth] = usePick(`${shop.id}/month`, now);
  const [day, setDay] = usePick(`${shop.id}/day`, "");
  if (!data) {
    return (
      <Card>
        <Waiting error={error} count={9} />
      </Card>
    );
  }
  const last = lastDay(month);
  const blank = (at(`${month}-01`).getDay() + 6) % 7;
  const rows = daysOf(data.rows, branch, Number(last.slice(8)), gap(today(), last)).map((r) => ({ ...r, avg: averageOf(r) }));
  const rated = rows.filter((r) => r.n);
  const best = rated.length > 0 && rated.reduce((a, r) => (r.avg > a.avg ? r : a));
  const weak = rated.length > 0 && rated.reduce((a, r) => (r.avg < a.avg ? r : a));
  const picked = rated.find((r) => r.day === day) || rated.at(-1);
  const first = data.rows.length ? monthOf(data.rows[0][1]) : now;
  const by = (n) => monthOf(addMonths(`${month}-01`, n));
  const tint = (r) => (r.n ? Math.round(Math.min(1, Math.max(0, (r.avg - 3) / 2)) * 46) + 6 : 0);
  return (
    <div className="main-side">
      <Card
        title={monthName(month)}
        acts={
          <>
            <IconButton icon="left" label="Month before" disabled={month <= first} onClick={() => setMonth(by(-1))} />
            <IconButton icon="right" label="Month after" disabled={month >= now} onClick={() => setMonth(by(1))} />
          </>
        }
      >
        <div className="cal">
          {WEEK.map((name) => (
            <span key={name} className="cal-h">
              {name}
            </span>
          ))}
          {Array.from({ length: blank }, (_, i) => (
            <i key={i} />
          ))}
          {rows.map((r) => (
            <button
              key={r.day}
              type="button"
              className={r.day === today() ? "today" : undefined}
              disabled={!r.n}
              aria-pressed={r === picked}
              aria-label={`${show(r.day)}, ${r.n ? `${rating(r.avg)} stars, ${plural(r.n, "review")}` : "no reviews"}`}
              style={{ "--tint": `${tint(r)}%` }}
              onClick={() => setDay(r.day)}
            >
              <small>{Number(r.day.slice(8))}</small>
              <b>{r.n > 0 && rating(r.avg)}</b>
            </button>
          ))}
        </div>
        <p className="scale">
          <span>3 stars or less</span>
          <i />
          <span>5 stars</span>
        </p>
      </Card>
      <Card title={picked ? show(picked.day, { weekday: "long", day: "numeric", month: "long" }) : "No reviews"}>
        {picked ? (
          <>
            <p className="big">
              <Figure value={rating(picked.avg)} />
              <StarRow value={picked.avg} size={16} /> from {plural(picked.n, "review")}
            </p>
            <StarBars stars={picked.stars} />
            <Facts
              rows={[
                ["Best day", `${show(best.day, DAY_MONTH)}, ${rating(best.avg)}`],
                ["Weakest day", `${show(weak.day, DAY_MONTH)}, ${rating(weak.avg)}`],
              ]}
            />
          </>
        ) : (
          <Empty>No reviews in this month.</Empty>
        )}
      </Card>
    </div>
  );
}
