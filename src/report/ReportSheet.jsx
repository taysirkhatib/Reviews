import { langOf } from "../core/look";
import "./ReportSheet.css";

// ONE AI REPORT as a printed page (A4). The numbers in the header come from the database (row.stats); the
// words come from the AI (row.report), already checked by the server. Order: what happened (headline,
// summary), the numbers at a glance, the findings with their evidence, what guests praise and keep asking
// for, what to do, and the AI's note on the data. Used by the shop's dashboard and by super admin (without the guests' quotes).
// The sheet is styled on its own (ReportSheet.css): paper in the light theme and in print, dark in the dark theme.
//   brand   { name, mark } of the shop; label: what the page is called, when it isn't the weekly or monthly report

const KIND_TEXT = { problem: "Problem", improvement: "Improvement", strength: "Strength", watch: "Watch" };
const CONFIDENCE = { high: ["High confidence", "100%"], medium: ["Medium confidence", "66%"], low: ["Low confidence", "33%"] };

const fmtAvg = (value) => (value == null ? "–" : Number(value).toFixed(2));
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// "Takeaway / delivery · Mon 08 Dec 08:14 · 1 star": where a quoted comment came from (row.stats.comments)
function quoteMeta(comment) {
  if (!comment) return "";
  return [comment.order_type, comment.when, comment.overall != null && plural(comment.overall, "star")].filter(Boolean).join(" · ");
}

// One number at a glance; the pill under it says how it moved (green better, red worse).
function Glance({ label, now, before, format = (v) => v ?? 0, lowerIsBetter = false, note }) {
  let pill = null;
  if (before != null && now != null) {
    const moved = Number(now) !== Number(before);
    const up = Number(now) > Number(before);
    const tone = !moved ? "" : (lowerIsBetter ? !up : up) ? " good" : " bad";
    pill = (
      <span className={`air-pill${tone}`}>
        {moved ? (up ? "▲ " : "▼ ") : ""}was {format(before)}
      </span>
    );
  } else if (note) {
    pill = <span className="air-pill call">{note}</span>;
  }
  return (
    <div className="air-glance-cell">
      <span className="air-glance-label">{label}</span>
      <b>{format(now)}</b>
      {pill}
    </div>
  );
}

// "What guests love" / "Requests & complaints": each theme with a bar as long as its share of comments.
function Themes({ list, max, empty, withKind }) {
  if (!list.length) return <p className="air-none">{empty}</p>;
  return (
    <ul className="air-themes">
      {list.map((theme, i) => (
        <li key={i}>
          <div className="air-theme-row">
            <span>
              {withKind && (
                <i className={`air-mini ${theme.kind}`}>{theme.kind === "complaint" ? "Complaint" : "Request"}</i>
              )}
              {theme.theme}
            </span>
            <em>{plural(theme.refs.length, "comment")}</em>
          </div>
          <div className={`air-track ${withKind ? theme.kind : ""}`} aria-hidden="true">
            <i style={{ width: `${Math.round((theme.refs.length / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function ReportSheet({ row, brand, scopeName, label, sheetRef, style }) {
  const stats = row.stats || {};
  const report = row.report;
  const all = stats.groups?.all?.[0] || {};
  const cur = all.current || {};
  const prev = all.previous || null;
  const kindLabel = label || (row.kind === "monthly" ? "Monthly report" : "Weekly report");
  const made = new Date(row.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  const comments = new Map((stats.comments || []).map((c) => [String(c.ref), c]));
  const themeMax = report
    ? Math.max(1, ...[...report.praise, ...report.requests].map((t) => t.refs.length))
    : 1;
  const toCall = stats.follow_up?.not_contacted_yet ?? 0;

  return (
    <article className="air-sheet" ref={sheetRef} style={style}>
      <header className="air-top">
        <div>
          <div className="air-brand" lang={langOf(brand.name)}>
            {brand.name}
            {brand.mark && <sup>{brand.mark}</sup>}
          </div>
          <div className="air-kind">
            {kindLabel.toUpperCase()} · {scopeName.toUpperCase()}
          </div>
        </div>
        <div className="air-period">
          <b>{row.period_label}</b>
          {stats.previous_period?.label && <span>compared with {stats.previous_period.label}</span>}
        </div>
      </header>

      {!report ? (
        <section className="air-failed">
          <h2>This report couldn&apos;t be written.</h2>
          <p>It will show here once it is written.</p>
        </section>
      ) : (
        <>
          <section className="air-lead">
            <h2>{report.headline}</h2>
            <p>{report.summary}</p>
          </section>

          <section className="air-glance" aria-label="At a glance">
            <Glance label="Reviews" now={cur.reviews} before={prev?.reviews} />
            <Glance label="Average rating" now={cur.overall_avg} before={prev?.overall_avg} format={fmtAvg} />
            <Glance label="Low ratings" now={cur.low_ratings} before={prev?.low_ratings} lowerIsBetter />
            <Glance label="Still to call" now={toCall} note={toCall ? "left a phone" : "nobody waiting"} />
          </section>

          {report.insights.length > 0 && (
            <section className="air-block">
              <h3>Key findings</h3>
              <ol className="air-findings">
                {report.insights.map((insight, i) => {
                  const [confText, confLevel] = CONFIDENCE[insight.confidence] || ["", "0%"];
                  return (
                    <li key={i} className={`air-finding k-${insight.kind}`}>
                      <span className="air-num">{i + 1}</span>
                      <div className="air-finding-body">
                        <div className="air-finding-head">
                          <span className="air-tag">{KIND_TEXT[insight.kind] || insight.kind}</span>
                          <h4>{insight.title}</h4>
                          {confText && (
                            <span className="air-conf">
                              <i style={{ "--lvl": confLevel }} aria-hidden="true" />
                              {confText}
                            </span>
                          )}
                        </div>
                        <p>{insight.finding}</p>
                        {insight.evidence.length > 0 && (
                          <ul className="air-evidence">
                            {insight.evidence.map((fact, j) => (
                              <li key={j}>{fact}</li>
                            ))}
                          </ul>
                        )}
                        {(insight.quotes || []).map((quote) => {
                          const meta = quoteMeta(comments.get(String(quote.ref)));
                          return (
                            <figure key={quote.ref} className="air-quote">
                              <div>
                                <blockquote>{quote.text}</blockquote>
                                {meta && <figcaption>{meta}</figcaption>}
                              </div>
                            </figure>
                          );
                        })}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {(report.praise.length > 0 || report.requests.length > 0) && (
            <section className="air-two">
              <div className="air-box love">
                <h3>What guests love</h3>
                <Themes list={report.praise} max={themeMax} empty="Nothing praised repeatedly." />
              </div>
              <div className="air-box asks">
                <h3>Requests &amp; complaints</h3>
                <Themes list={report.requests} max={themeMax} empty="No repeated requests or complaints." withKind />
              </div>
            </section>
          )}

          {report.actions.length > 0 && (
            <section className="air-block air-actions">
              <h3>What to do this week</h3>
              <ol>
                {report.actions.map((action, i) => (
                  <li key={i}>
                    <b>{action.title}</b>
                    <p>{action.detail}</p>
                    {action.insight && <span className="air-for">→ Finding {action.insight}</span>}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {report.data_note && (
            <p className="air-note">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v6M12 7.5v.5" />
              </svg>
              {report.data_note}
            </p>
          )}
        </>
      )}

      <footer className="air-foot">
        Written by AI from {plural(cur.reviews ?? 0, "review")} and {plural(stats.comments_total ?? 0, "comment")}. Every
        number was counted by the database; a change is only called a change when it is larger than chance. Made {made}.
      </footer>
    </article>
  );
}
