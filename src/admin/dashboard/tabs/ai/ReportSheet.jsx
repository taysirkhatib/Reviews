import { BRAND } from "../../../../config/brand";

// ONE AI REPORT as a printed page (A4). The numbers in the header come from the database (row.stats); the
// words come from the AI (row.report), already checked by the server. Order: what happened (headline,
// summary), the findings with their evidence, what guests praise and keep asking for, and last what to do.
// The sheet is styled on its own (AiReports.css, .air-sheet), so it prints the same in a new window.

const KIND_TEXT = { problem: "Problem", improvement: "Improvement", strength: "Strength", watch: "Watch" };
const CONFIDENCE_TEXT = { high: "High confidence", medium: "Medium confidence", low: "Low confidence" };

const fmtAvg = (value) => (value == null ? "–" : Number(value).toFixed(2));
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function Glance({ label, now, before, format = (v) => v ?? 0, lowerIsBetter = false }) {
  const shown = format(now);
  let trend = null;
  if (before != null && now != null && Number(now) !== Number(before)) {
    const up = Number(now) > Number(before);
    const good = lowerIsBetter ? !up : up;
    trend = <span className={good ? "good" : "bad"}>{up ? "▲" : "▼"}</span>;
  }
  return (
    <div className="air-glance-cell">
      <span className="air-glance-label">{label}</span>
      <b>{shown}</b>
      <small>
        {before != null ? (
          <>
            {trend} was {format(before)}
          </>
        ) : (
          " "
        )}
      </small>
    </div>
  );
}

export default function ReportSheet({ row, scopeName, sheetRef }) {
  const stats = row.stats || {};
  const report = row.report;
  const all = stats.groups?.all?.[0] || {};
  const cur = all.current || {};
  const prev = all.previous || null;
  const kindLabel = row.kind === "monthly" ? "Monthly report" : "Weekly report";
  const made = new Date(row.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

  return (
    <article className="air-sheet" ref={sheetRef}>
      <header className="air-top">
        <div>
          <div className="air-brand">
            {BRAND.name}
            {BRAND.mark && <sup>{BRAND.mark}</sup>}
          </div>
          <div className="air-kind">{kindLabel.toUpperCase()} · {scopeName.toUpperCase()}</div>
        </div>
        <div className="air-period">
          <b>{row.period_label}</b>
          {stats.previous_period?.label && <span>compared with {stats.previous_period.label}</span>}
        </div>
      </header>

      {!report ? (
        <section className="air-failed">
          <h2>This report couldn't be written.</h2>
          <p>{row.error || "Unknown error."}</p>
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
            <Glance label="Still to call" now={stats.follow_up?.not_contacted_yet ?? 0} />
          </section>

          {report.insights.length > 0 && (
            <section className="air-block">
              <h3>Key findings</h3>
              <ol className="air-findings">
                {report.insights.map((insight, i) => (
                  <li key={i} className={`air-finding k-${insight.kind}`}>
                    <div className="air-finding-head">
                      <span className="air-num">{i + 1}</span>
                      <span className="air-tag">{KIND_TEXT[insight.kind] || insight.kind}</span>
                      <h4>{insight.title}</h4>
                      <span className="air-conf">{CONFIDENCE_TEXT[insight.confidence]}</span>
                    </div>
                    <p>{insight.finding}</p>
                    {insight.evidence.length > 0 && (
                      <ul className="air-evidence">
                        {insight.evidence.map((fact, j) => (
                          <li key={j}>{fact}</li>
                        ))}
                      </ul>
                    )}
                    {insight.quotes.map((quote) => (
                      <blockquote key={quote.ref}>“{quote.text}”</blockquote>
                    ))}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {(report.praise.length > 0 || report.requests.length > 0) && (
            <section className="air-block air-two">
              <div>
                <h3>What guests love</h3>
                {report.praise.length ? (
                  <ul className="air-themes">
                    {report.praise.map((theme, i) => (
                      <li key={i}>
                        <span>{theme.theme}</span>
                        <em>{plural(theme.refs.length, "comment")}</em>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="air-none">Nothing praised repeatedly.</p>
                )}
              </div>
              <div>
                <h3>Requests &amp; complaints</h3>
                {report.requests.length ? (
                  <ul className="air-themes">
                    {report.requests.map((theme, i) => (
                      <li key={i}>
                        <span>
                          <i className={`air-mini ${theme.kind}`}>{theme.kind === "complaint" ? "Complaint" : "Request"}</i>
                          {theme.theme}
                        </span>
                        <em>{plural(theme.refs.length, "comment")}</em>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="air-none">No repeated requests or complaints.</p>
                )}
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

          {report.data_note && <p className="air-note">{report.data_note}</p>}
        </>
      )}

      <footer className="air-foot">
        Written by AI from {plural(cur.reviews ?? 0, "review")} and {plural(stats.comments_total ?? 0, "comment")}. Every
        number was counted by the database; a change is only called a change when it is larger than chance. Made {made}.
      </footer>
    </article>
  );
}
