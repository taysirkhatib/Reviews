import { langOf } from "../core/look";
import ReportMap from "./ReportMap";
import "./ReportSheet.css";

// ONE AI REPORT as a printed page (A4), like a business report: everything in lists. The key figures and the averages by hour
// come from the database (row.stats); the words come from the AI (row.report), already checked by the server. Order: the
// headline, each finding with its proof and what to do about it, the key figures, where it happened, how last time's
// suggestions did, what guests keep saying, and the AI's note on the data. Used by the shop's dashboard and by super admin
// (without the guests' quotes). Reports from before January 2027 have no figure, goal or last_advice: they show without them.
// The sheet is styled on its own (ReportSheet.css): paper in the light theme and in print, dark in the dark theme.
//   brand   { name, mark } of the shop; label: what the page is called, when it isn't the weekly or monthly report

const KIND_TEXT = { problem: "Problem", improvement: "Improvement", strength: "Strength", watch: "Watch" };
const RESULT_TEXT = { better: "Better", same: "No change", worse: "Worse" };
const THEME_TEXT = { praise: "Praise", complaint: "Complaint", suggestion: "Request" };

const fmtAvg = (value) => (value == null ? "–" : Number(value).toFixed(2));
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// "Takeaway / delivery, Mon 08 Dec 08:14": where a quoted comment came from (row.stats.comments)
const quoteMeta = (comment) => [comment?.order_type, comment?.when].filter(Boolean).join(", ");

// Each finding in a row with the action that answers it. An action of no finding (a request of the guests) comes after them.
function Findings({ insights, actions, comments, period }) {
  const own = insights.map((_, i) => actions.find((action) => action.insight === i + 1));
  const rows = [
    ...insights.map((insight, i) => ({ insight, action: own[i] })),
    ...actions.filter((action) => !own.includes(action)).map((action) => ({ action })),
  ];
  const goals = actions.some((action) => action.goal);
  if (!rows.length) return null;
  return (
    <section>
      <h3>Findings and what to do</h3>
      <table className={`air-find${goals ? " goals" : ""}`}>
        <thead>
          <tr>
            <th scope="col">Finding</th>
            <th scope="col">What we saw</th>
            <th scope="col">What to do this {period}</th>
            {goals && <th scope="col">Goal</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ insight, action }, i) => {
            const quote = insight?.quotes?.[0];
            const meta = quote && quoteMeta(comments.get(String(quote.ref)));
            return (
              <tr key={i}>
                <td>
                  {insight && <span className={`air-kind k-${insight.kind}`}>{KIND_TEXT[insight.kind] || insight.kind}</span>}
                  <b>{insight ? insight.title : "A request of your guests"}</b>
                </td>
                <td>
                  {insight?.figure && <p>{insight.figure}</p>}
                  {insight && (!insight.figure || !quote) && <p>{insight.finding}</p>}
                  {quote && (
                    <figure>
                      <blockquote>“{quote.text}”</blockquote>
                      {meta && <figcaption>{meta}</figcaption>}
                    </figure>
                  )}
                </td>
                <td data-label={`What to do this ${period}`}>
                  {action ? (
                    <>
                      <b>{action.title}</b>
                      <p>{action.detail}</p>
                    </>
                  ) : (
                    <p>Nothing to do here for now.</p>
                  )}
                </td>
                {goals && <td data-label="Goal">{action?.goal && <b>{action.goal}</b>}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

// The numbers with last time's. better: which way is good (1 up, -1 down); the average is coloured only when it really changed
function KeyFigures({ all, toCall, period }) {
  const { current: now = {}, previous: before } = all;
  const moved = (all.changes || []).some((change) => change.measure === "overall");
  const rows = [
    { name: "Average rating", key: "overall_avg", digits: 2, better: moved ? 1 : 0 },
    { name: "Low ratings", key: "low_ratings", digits: 0, better: -1 },
    { name: "Reviews", key: "reviews", digits: 0, better: 0 },
  ];
  const change = ({ key, digits, better }) => {
    if (now[key] == null || before[key] == null) return null;
    const by = Number((now[key] - before[key]).toFixed(digits));
    const tone = by * better > 0 ? "k-strength" : by * better < 0 ? "k-problem" : undefined;
    return <span className={tone}>{by === 0 ? "0" : `${by > 0 ? "+" : "−"}${Math.abs(by).toFixed(digits)}`}</span>;
  };
  const show = (value, digits) => (digits ? fmtAvg(value) : value ?? 0);
  return (
    <section>
      <h3>Key figures</h3>
      <table className="air-key">
        <thead>
          <tr>
            <th scope="col">Measure</th>
            <th scope="col">This {period}</th>
            {before && <th scope="col">Last {period}</th>}
            {before && <th scope="col">Change</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <td>{row.name}</td>
              <td>{show(now[row.key], row.digits)}</td>
              {before && <td>{show(before[row.key], row.digits)}</td>}
              {before && <td>{change(row)}</td>}
            </tr>
          ))}
          <tr>
            <td>Guests still to call</td>
            <td>{toCall ?? 0}</td>
            {before && <td colSpan={2} />}
          </tr>
        </tbody>
      </table>
    </section>
  );
}

export default function ReportSheet({ row, brand, scopeName, label, sheetRef, style }) {
  const stats = row.stats || {};
  const report = row.report;
  const all = stats.groups?.all?.[0] || {};
  const monthly = row.kind === "monthly";
  const period = monthly ? "month" : "week";
  const made = new Date(row.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  const comments = new Map((stats.comments || []).map((c) => [String(c.ref), c]));
  const themes = report ? [...report.praise.map((t) => ({ ...t, kind: "praise" })), ...report.requests].sort((a, b) => b.refs.length - a.refs.length) : [];
  const advice = report?.last_advice || [];

  return (
    <article className="air-sheet" ref={sheetRef} style={style}>
      <header className="air-top">
        <div>
          <div className="air-brand" lang={langOf(brand.name)}>
            {brand.name}
            {brand.mark && <sup>{brand.mark}</sup>}
          </div>
          <h2>{label || `${monthly ? "Monthly" : "Weekly"} performance report`}</h2>
        </div>
        <dl>
          <dt>Branch</dt>
          <dd>{scopeName}</dd>
          <dt>{monthly ? "Month" : "Week"}</dt>
          <dd>{row.period_label}</dd>
          {stats.previous_period?.label && (
            <>
              <dt>Compared with</dt>
              <dd>{stats.previous_period.label}</dd>
            </>
          )}
        </dl>
      </header>

      {!report ? (
        <section className="air-failed">
          <h3>This report couldn&apos;t be written.</h3>
          <p>It will show here once it is written.</p>
        </section>
      ) : (
        <>
          <section className="air-lead">
            <p>{report.headline}</p>
            <p>{report.summary}</p>
          </section>

          <Findings insights={report.insights} actions={report.actions} comments={comments} period={period} />

          <div className="air-pair">
            <KeyFigures all={all} toCall={stats.follow_up?.not_contacted_yet} period={period} />
            <ReportMap stats={stats} />
            {advice.length > 0 && (
              <section>
                <h3>What we suggested last {period}</h3>
                <table className="air-advice">
                  <tbody>
                    {advice.map((item, i) => (
                      <tr key={i}>
                        <td>
                          {item.title}
                          <p>{item.note}</p>
                        </td>
                        <td>
                          <span className={`air-kind r-${item.result}`}>{RESULT_TEXT[item.result]}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
            {themes.length > 0 && (
              <section>
                <h3>What guests keep telling you</h3>
                <table className="air-says">
                  <thead>
                    <tr>
                      <th scope="col">Guests</th>
                      <th scope="col">What they say</th>
                      <th scope="col">Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {themes.map((theme, i) => (
                      <tr key={i}>
                        <td>{theme.refs.length}</td>
                        <td>{theme.theme}</td>
                        <td>
                          <span className={`air-kind k-${theme.kind}`}>{THEME_TEXT[theme.kind]}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </div>

          {report.data_note && <p className="air-note">{report.data_note}</p>}
        </>
      )}

      <footer className="air-foot">
        Written by AI from {plural(all.current?.reviews ?? 0, "review")} and {plural(stats.comments_total ?? 0, "comment")}. The numbers are
        counted, not guessed. Made {made}.
      </footer>
    </article>
  );
}
