import { useEffect, useRef, useState } from "react";
import Icon from "../../../../ui/Icon";
import { getAiReport, listAiReports } from "../../../../core/aiReports";
import { fetchAiReportsSettings } from "../../../../core/siteSettings";
import { DASHBOARD as DASHBOARD_ERRORS, isMissingSetup } from "../../../../errors";
import ReportSheet from "./ReportSheet";
import { PeriodPicker } from "./ReportPickers";
import "./AiReports.css";

const LOADING = { rows: [], loading: true, error: false, missing: false };

// Opens the sheet alone in a new window with the site's styles, and prints it (or saves it as PDF).
function printSheet(sheet, title) {
  const win = window.open("", "_blank");
  if (!win) return false;
  const styles = [...document.querySelectorAll('style, link[rel="stylesheet"]')].map((el) => el.outerHTML).join("");
  win.document.write(
    `<!DOCTYPE html><html><head><meta charset="utf-8"><base href="${document.baseURI}">${styles}</head>` +
      `<body class="air-print">${sheet.outerHTML}</body></html>`
  );
  win.document.close();
  win.document.title = title; // as text: a branch name is never read as HTML
  const go = () => {
    win.focus();
    win.print();
  };
  if (win.document.readyState === "complete") setTimeout(go, 300);
  else win.addEventListener("load", () => setTimeout(go, 300));
  return true;
}

// AI REPORTS: the reports the server writes (supabase/migrations/002_ai_reports_shops.sql): every Monday at 9:00 a weekly
// report per branch; on the 1st of the month at 9:00 a monthly report per branch and, with 2+ branches, a monthly
// overview of the whole shop that compares the branches. Who sees what (the database enforces the same):
//   one branch's login (lockedBranchId)      its branch's weekly and monthly reports
//   every branch's (the owner), 2+ branches  only the monthly overview of the shop
//   every branch's, a shop with 1 branch     that branch's weekly and monthly reports (they are its manager too)
// Super admin sees them all, writes one now, and switches them on or off.
export default function AiReportsTab({ branches = [], lockedBranchId = null }) {
  const open = branches.filter((b) => b.active !== false);
  const shopOnly = !lockedBranchId && open.length > 1;
  const kinds = shopOnly ? ["monthly"] : ["weekly", "monthly"];
  const [kind, setKind] = useState(kinds[0]);
  const scopeId = shopOnly ? null : lockedBranchId || open[0]?.id || branches[0]?.id || null;
  const scopeName = scopeId ? branches.find((b) => b.id === scopeId)?.name || "Branch" : "All branches";
  const [list, setList] = useState(LOADING);
  const [period, setPeriod] = useState(null); // period_start shown (null = the newest)
  const [report, setReport] = useState({ row: null, error: false }); // the whole report shown
  const [blocked, setBlocked] = useState(false); // the browser blocked the print window
  const [aiOn, setAiOn] = useState(null); // switched on or off in super admin (null: not known yet)
  const sheetRef = useRef(null);

  useEffect(() => {
    let alive = true;
    fetchAiReportsSettings(10000).then(({ data }) => alive && setAiOn(data?.enabled !== false));
    return () => {
      alive = false;
    };
  }, []);

  // the reports of this kind, newest first
  useEffect(() => {
    let alive = true;
    listAiReports(kind, scopeId).then(({ data, error }) => {
      if (!alive) return;
      const missing = Boolean(error) && isMissingSetup(error);
      setList({ rows: data || [], loading: false, error: Boolean(error) && !missing, missing });
    });
    return () => {
      alive = false;
    };
  }, [kind, scopeId]);

  const shown = list.rows.find((r) => r.period_start === period) || list.rows[0] || null;

  // load the whole report when the one shown changes
  useEffect(() => {
    if (!shown) return setReport({ row: null, error: false });
    let alive = true;
    getAiReport(shown.id).then(({ data, error }) => alive && setReport({ row: data || null, error: Boolean(error) }));
    return () => {
      alive = false;
    };
  }, [shown?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function pickKind(key) {
    if (key === kind) return;
    setKind(key);
    setList(LOADING); // the other kind's reports don't show meanwhile
    setPeriod(null);
  }

  function print() {
    if (!sheetRef.current) return;
    const title = `${kind === "monthly" ? "Monthly" : "Weekly"} report · ${scopeName} · ${report.row.period_label}`;
    setBlocked(!printSheet(sheetRef.current, title));
  }

  const problem = list.error ? DASHBOARD_ERRORS.reportsFailed : report.error ? DASHBOARD_ERRORS.reportFailed : blocked ? DASHBOARD_ERRORS.popupBlocked : "";

  return (
    <section className="air" aria-label="AI reports">
      <div className="air-bar">
        {kinds.length > 1 && (
          <div className="air-seg" role="group" aria-label="Report kind">
            {[
              ["weekly", "Weekly"],
              ["monthly", "Monthly"],
            ].map(([key, label]) => (
              <button key={key} type="button" className={`chip${kind === key ? " active" : ""}`} aria-pressed={kind === key} onClick={() => pickKind(key)}>
                {label}
              </button>
            ))}
          </div>
        )}
        {(shown || list.loading) && (
          <div className="air-field">
            <span aria-hidden="true">PERIOD</span>
            {shown ? (
              <PeriodPicker kind={kind} reports={list.rows} value={shown} onChange={(r) => setPeriod(r.period_start)} />
            ) : (
              <span className="air-pick-ghost" aria-hidden="true" />
            )}
          </div>
        )}
        <div className="air-bar-end">
          {report.row && (
            <button type="button" className="tbtn" onClick={print}>
              <Icon name="download" size={15} /> PRINT / PDF
            </button>
          )}
        </div>
      </div>

      {problem && <p className="air-msg warn">{problem}</p>}

      {list.loading || aiOn === null || (shown && !report.row && !report.error) ? (
        <div className="air-sheet air-ghost" aria-busy="true" />
      ) : report.row ? (
        <ReportSheet row={report.row} scopeName={scopeName} sheetRef={sheetRef} />
      ) : (
        !problem && (
          <div className="ai-empty">
            <span className="ai-mark" aria-hidden="true">
              <Icon name="sparkle" size={26} />
            </span>
            <h2>No {kind} report yet</h2>
            <p>
              {list.missing || !aiOn
                ? "AI reports are switched off, so no new reports are written."
                : kind === "weekly"
                  ? "A report on last week is written every Monday at 9:00."
                  : shopOnly
                    ? "An overview of last month, comparing all the branches, is written on the 1st of every month at 9:00."
                    : "A report on last month is written on the 1st of every month at 9:00."}
            </p>
          </div>
        )
      )}
    </section>
  );
}
