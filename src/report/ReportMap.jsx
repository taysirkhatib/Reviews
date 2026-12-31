// WHERE IT HAPPENED, on an AI report: the average ratings in a small table. A branch's report: order types by the hours of
// the day (one row when the shop doesn't tell them apart). The whole shop's: its branches by question, the lowest first.
// Red = it really fell (the database's "changes"; what it was stands under it) or it is under LOW.
// Everything comes from row.stats (ai_report_stats in supabase/migrations/002_ai_reports_shops.sql).

const MIN_REVIEWS = 8; // fewer say nothing: the same as in ai_report_stats() and the ai-report function
const LOW = 3.5;
const BRANCHES_MAX = 6;

const hours = (daypart) => daypart.replace(/^.*?(\d+)-(\d+)$/, "$1\u00a0–\u00a0$2"); // "Morning 6-10" → "6 – 10", never on two lines

// one cell: a group of the numbers, and which average of it ("overall" or a question's key)
function cellOf(group, measure) {
  const value = measure === "overall" ? group?.current?.overall_avg : group?.current?.questions?.[measure];
  if (value == null || group.current.reviews < MIN_REVIEWS) return {};
  const change = (group.changes || []).find((c) => c.measure === measure);
  const fell = change && Number(change.to) < Number(change.from);
  return { value: Number(value), was: fell ? Number(change.from) : null, bad: fell || value < LOW };
}

function tableOf({ scope, groups = {}, questions }) {
  const now = (list) => (list || []).filter((group) => group.current);
  const branches = now(groups.branch);
  if (scope === "company" && branches.length > 1) {
    const list = [{ key: "overall", label: "Overall" }, ...(questions || [])];
    const lowest = [...branches].sort((a, b) => a.current.overall_avg - b.current.overall_avg).slice(0, BRANCHES_MAX);
    return {
      title: branches.length > BRANCHES_MAX ? `Average rating, the ${BRANCHES_MAX} lowest branches` : "Average rating by branch",
      first: "Branch",
      cols: list.map((q) => q.label),
      rows: lowest.map((b) => ({ name: b.group, reviews: b.current.reviews, cells: list.map((q) => cellOf(b, q.key)) })),
    };
  }
  const dayparts = now(groups.daypart);
  const types = now(groups.order_type);
  const both = now(groups.order_type_and_daypart);
  const row = (name, reviews, find) => ({ name, reviews, cells: dayparts.map((d) => cellOf(find(d.group), "overall")) });
  return {
    title: types.length ? "Average rating by order type and hour" : "Average rating by hour",
    first: types.length ? "Order type" : "Hour",
    cols: dayparts.map((d) => hours(d.group)),
    rows: types.length
      ? types.map((t) => row(t.group, t.current.reviews, (daypart) => both.find((g) => g.group === `${t.group}, ${daypart}`)))
      : [row("Every visit", groups.all?.[0]?.current?.reviews ?? 0, (daypart) => dayparts.find((d) => d.group === daypart))],
  };
}

export default function ReportMap({ stats }) {
  const { title, first, cols, rows } = tableOf(stats);
  if (!cols.length || !rows.length) return null;
  return (
    <section>
      <h3>{title}</h3>
      <table className="air-map">
        <thead>
          <tr>
            {[first, ...cols].map((col) => (
              <th key={col} scope="col">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, reviews, cells }) => (
            <tr key={name}>
              <td>{name}</td>
              {cells.some((cell) => cell.value != null) ? (
                cells.map(({ value, was, bad }, i) => (
                  <td key={i} className={bad ? "bad" : undefined}>
                    {value == null ? <span title="Too few ratings">–</span> : value.toFixed(2)}
                    {was != null && <small>was {was.toFixed(2)}</small>}
                  </td>
                ))
              ) : (
                <td colSpan={cols.length} className="few">
                  Too few ratings to compare ({reviews})
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
