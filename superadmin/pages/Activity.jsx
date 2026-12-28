import { useState } from "react";
import { usernameOf } from "../../src/core/usernames";
import { LOG_TYPES } from "../lib/choices";
import { useAdmins, useLog, useLogDays } from "../lib/data";
import { clock, DAY_MONTH, gap, show, today } from "../lib/days";
import { exportLog } from "../lib/exports";
import { LOG_ICONS, whoDid } from "../lib/log";
import { usePick } from "../lib/picks";
import { useLast, useSettled } from "../lib/settle";
import { plural, same } from "../lib/text";
import { Search } from "../ui/Form";
import Icon from "../ui/Icon";
import { Button, Card, Dot, Empty, Head, Waiting, Who } from "../ui/Parts";
import Select from "../ui/Select";
import { ShopLink } from "../ui/ShopLink";
import Table from "../ui/Table";
import WorkButton from "../ui/WorkButton";

// THE ACTIVITY LOG: one block a day, the newest open, the older ones folded. A search opens them all
const TIMES = [["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"], ["", "Any time"]];
const NO_FILTER = { who: "", shop: "", type: "", days: "30", q: "" };
const DAYS = 14; // days shown at first, and with each "Show more days"

export default function Activity({ shops }) {
  const [filters, setFilters] = usePick("activity/filters", NO_FILTER);
  const [shown, setShown] = usePick("activity/shown", DAYS);
  const [open, setOpen] = useState({}); // day → opened or folded by hand
  const q = useSettled(filters.q);
  const asked = { ...filters, q };
  const { data: fresh, error } = useLogDays(asked, shown);
  const data = useLast(fresh);
  const admins = useAdmins().data || [];
  const pick = (part) => (value) => {
    setFilters({ ...filters, [part]: value });
    setShown(DAYS);
  };
  return (
    <>
      <Head title="Activity log">
        <WorkButton kind="line" icon="download" need="see" work={() => exportLog(asked)} done="Downloaded">
          Export CSV
        </WorkButton>
      </Head>
      <Card className="flush">
        <div className="bar filters">
          <Select label="Who" value={filters.who} onChange={pick("who")} options={[["", "Everybody"], ...admins.map((a) => [a.id, a.name]), ["owners", "Shop owners"], ["system", "Automatic"]]} />
          <Select label="Shop" value={filters.shop} onChange={pick("shop")} options={[["", "All shops"], ...shops.map((s) => [s.id, s.name])]} />
          <Select label="What" value={filters.type} onChange={pick("type")} options={[["", "Everything"], ...Object.entries(LOG_TYPES)]} />
          <Select label="When" value={filters.days} onChange={pick("days")} options={TIMES} />
          <Search label="Search the log" value={filters.q} onChange={pick("q")} />
          <Button kind="text" disabled={same(filters, NO_FILTER)} onClick={() => (setFilters(NO_FILTER), setShown(DAYS))}>
            Clear
          </Button>
        </div>
        {!data ? (
          <div className="pad">
            <Waiting error={error} count={10} />
          </div>
        ) : !data.total ? (
          <Empty>Nothing fits these filters.</Empty>
        ) : (
          <>
            {data.days.map(({ day, n }, i) => {
              const on = open[day] ?? (i === 0 || Boolean(q.trim()));
              return <Day key={day} day={day} n={n} on={on} filters={asked} shops={shops} fold={() => setOpen({ ...open, [day]: !on })} />;
            })}
            {data.total > data.days.length && (
              <footer className="pager">
                <span>
                  {data.days.length} of {plural(data.total, "day")}
                </span>
                <Button kind="text" onClick={() => setShown(shown + DAYS)}>
                  Show more days
                </Button>
              </footer>
            )}
          </>
        )}
      </Card>
    </>
  );
}

const nameOf = (day) => {
  const ago = gap(today(), day);
  return `${ago === 0 ? "Today, " : ago === 1 ? "Yesterday, " : ""}${show(day, { weekday: "long", ...DAY_MONTH })}`;
};
function Day({ day, n, on, filters, shops, fold }) {
  const { data: fresh, error } = useLog(filters, day, day, 1000, on);
  const data = useLast(fresh);
  return (
    <>
      <button type="button" className="fold" aria-expanded={on} onClick={fold}>
        <Icon name="right" size={14} />
        <b>{nameOf(day)}</b>
        <small>{plural(n, "entry", "entries")}</small>
      </button>
      {on &&
        (data ? (
          <Table
            className="log"
            columns={[["Time"], ["Who"], ["What"], ["Shop"], ["From", "far"]]}
            rows={data.map((e) => {
              const shop = shops.find((s) => s.id === e.shop);
              return {
                key: e.id,
                cells: [clock(e.at), whoDid(e), <Who pic={<Dot icon={LOG_ICONS[e.type]} />} first={e.what} second={usernameOf(e.more)} />, shop ? <ShopLink shop={shop} /> : e.shop_name || "–", <span className="soft">{e.from}</span>],
              };
            })}
          />
        ) : (
          <div className="pad">
            <Waiting error={error} count={Math.min(n, 5)} />
          </div>
        ))}
    </>
  );
}
