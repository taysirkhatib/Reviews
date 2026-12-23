import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../../../ui/Icon";
import { getAiReport, listAiReports, makeAiReports } from "../../../../core/aiReports";
import { fetchAiReportsSettings } from "../../../../core/siteSettings";
import { isMissingSetup } from "../../../../errors";
import { DASHBOARD as DASHBOARD_ERRORS } from "../../../../errors";
import ReportSheet from "./ReportSheet";
import { PeriodPicker, ReportBranchPicker } from "./ReportPickers";
import "./AiReports.css";

const POLL_MS = 6000; // while reports are being written, look for them this often
const POLL_FOR_MS = 5 * 60 * 1000; // and give up after this long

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

// AI REPORTS: the reports the server writes (supabase/ai-reports.sql): every Monday at 9:00 a weekly report
// per branch; on the 1st of the month at 9:00 a monthly report per branch and, with 2+ branches, a monthly
// overview of the whole company that compares the branches. Who sees what (the database enforces the same):
//   a branch manager        their branch's weekly and monthly reports
//   the owner, 2+ branches  only the monthly company overview
//   the owner, 1 branch     that branch's weekly and monthly reports (they are its manager too)
//   an admin                everything: either kind, any branch
// MAKE REPORTS (admins) writes the last full week's / month's now. Switched off in Settings > AI reports, no new
// reports are written (the button goes; the reports already written stay).
export default function AiReportsTab({ branches = [], role, lockedBranchId = null }) {
  const open = branches.filter((b) => b.active !== false);
  const multi = open.length > 1;
  const isAdmin = role === "superadmin";
  const companyOnly = role === "owner" && multi;
  const kinds = companyOnly ? ["monthly"] : ["weekly", "monthly"];
  const [pickedKind, setKind] = useState("weekly");
  const kind = kinds.includes(pickedKind) ? pickedKind : kinds[0];
  const [scope, setScope] = useState("company"); // an admin's pick: "company" or a branch id
  // there is no weekly company report: an admin on Weekly with "All branches" picked sees the first branch
  const adminScope = scope !== "company" ? scope : kind === "weekly" ? open[0]?.id ?? null : null;
  const scopeId =
    role === "branch" ? lockedBranchId
    : companyOnly ? null
    : isAdmin && multi ? adminScope
    : open[0]?.id ?? branches[0]?.id ?? null;
  const [list, setList] = useState({ rows: [], loading: true, error: "", missing: false });
  const [period, setPeriod] = useState(null); // period_start shown (null = the newest); kept when the branch changes
  const request = useRef(0);
  const [row, setRow] = useState(null);
  const [rowLoading, setRowLoading] = useState(false);
  const [making, setMaking] = useState(null); // { since } while waiting for new reports
  const [notice, setNotice] = useState("");
  const sheetRef = useRef(null);
  const [aiOn, setAiOn] = useState(true); // Settings > AI reports

  useEffect(() => {
    let alive = true;
    fetchAiReportsSettings(10000).then(({ data }) => alive && setAiOn(data?.enabled !== false));
    return () => {
      alive = false;
    };
  }, []);

  const nameOf = useCallback((id) => (id ? branches.find((b) => b.id === id)?.name || "Branch" : "All branches"), [branches]);

  // the reports of this kind for this branch (or the company), newest first
  const reload = useCallback(async () => {
    const id = ++request.current;
    const { data, error } = await listAiReports(kind, scopeId);
    if (id !== request.current) return data || []; // a newer kind or branch was picked meanwhile
    const missing = Boolean(error) && isMissingSetup(error);
    setList({ rows: data || [], loading: false, error: error && !missing ? error.message : "", missing });
    return data || [];
  }, [kind, scopeId]);

  useEffect(() => {
    setList((s) => ({ ...s, loading: true }));
    reload();
  }, [reload]);
  useEffect(() => setPeriod(null), [kind]); // another kind starts at its newest report

  const mine = useMemo(() => list.rows.filter((r) => (r.branch_id ?? null) === scopeId), [list.rows, scopeId]);
  const shown = mine.find((r) => r.period_start === period) || mine[0] || null;
  const newest = mine[0] || null;

  // load the whole report when the one shown changes (or was written again)
  useEffect(() => {
    if (!shown) return setRow(null);
    let alive = true;
    setRowLoading(true);
    getAiReport(shown.id).then(({ data }) => {
      if (!alive) return;
      setRow(data || null);
      setRowLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [shown?.id, shown?.created_at]); // eslint-disable-line react-hooks/exhaustive-deps

  // while the server writes: look for new reports every few seconds
  useEffect(() => {
    if (!making) return undefined;
    const timer = setInterval(async () => {
      const rows = await reload();
      const fresh = rows.some((r) => (r.branch_id ?? null) === scopeId && new Date(r.created_at) >= making.since);
      if (fresh || Date.now() - making.since > POLL_FOR_MS) {
        setMaking(null);
        setPeriod(null);
        if (!fresh) setNotice("The reports are taking longer than usual. Check again in a few minutes.");
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [making, reload, scopeId]);

  async function make(again) {
    setNotice("");
    const since = new Date(Date.now() - 5000);
    const { error } = await makeAiReports(
      again ? { kind, scope: "one", branchId: scopeId, force: true } : { kind, scope: "all" }
    );
    if (error) return setNotice(error.message);
    setMaking({ since });
  }

  function print() {
    if (!sheetRef.current) return;
    const title = `${kind === "monthly" ? "Monthly" : "Weekly"} report · ${nameOf(scopeId)} · ${row?.period_label || ""}`;
    if (!printSheet(sheetRef.current, title)) setNotice(DASHBOARD_ERRORS.popupBlocked);
  }

  const canMake = isAdmin && aiOn;

  if (list.missing) {
    return (
      <section className="ai-empty" aria-label="AI reports">
        <span className="ai-mark" aria-hidden="true">
          <Icon name="sparkle" size={26} />
        </span>
        <h2>AI reports need a one-time setup</h2>
        <p>Run supabase/ai-reports.sql in Supabase&apos;s SQL Editor, then deploy the ai-report server function (README, &quot;AI reports&quot;).</p>
      </section>
    );
  }

  return (
    <section className="air" aria-label="AI reports">
      <div className="air-bar">
        {kinds.length > 1 && (
        <div className="air-seg" role="group" aria-label="Report kind">
          {[
            ["weekly", "Weekly"],
            ["monthly", "Monthly"],
          ].map(([key, label]) => (
            <button key={key} type="button" className={`chip${kind === key ? " active" : ""}`} aria-pressed={kind === key} onClick={() => setKind(key)}>
              {label}
            </button>
          ))}
        </div>
        )}
        {isAdmin && multi && (
          <div className="air-field">
            <span aria-hidden="true">BRANCH</span>
            <ReportBranchPicker
              branches={branches}
              value={scopeId}
              allowCompany={kind === "monthly"}
              onChange={(id) => setScope(id ?? "company")}
            />
          </div>
        )}
        {(shown || list.loading) && (
          <div className="air-field">
            <span aria-hidden="true">PERIOD</span>
            {shown ? (
              <PeriodPicker kind={kind} reports={mine} value={shown} onChange={(r) => setPeriod(r.period_start)} />
            ) : (
              <span className="air-pick-ghost" aria-hidden="true" />
            )}
          </div>
        )}
        <div className="air-bar-end">
          {row && (
            <button type="button" className="tbtn" onClick={print}>
              <Icon name="download" size={15} /> PRINT / PDF
            </button>
          )}
          {canMake && (
            <button type="button" className="tbtn air-make" disabled={Boolean(making)} onClick={() => make(Boolean(newest && shown?.id === newest.id))}>
              <Icon name="sparkle" size={15} /> {making ? "WRITING…" : newest && shown?.id === newest.id ? "MAKE AGAIN" : "MAKE REPORTS"}
            </button>
          )}
        </div>
      </div>

      {making && (
        <p className="air-msg">
          <span className="air-spin" aria-hidden="true" /> Writing the {kind} reports. This takes about 1–3 minutes; you can keep using
          the dashboard.
        </p>
      )}
      {!aiOn && isAdmin && shown && <p className="air-msg">AI reports are switched off in Settings: no new reports are written.</p>}
      {notice && <p className="air-msg warn">{notice}</p>}
      {list.error && <p className="air-msg warn">Couldn&apos;t load the reports: {list.error}</p>}

      {list.loading ? (
        <div className="air-sheet air-ghost" aria-busy="true" />
      ) : !shown ? (
        <div className="ai-empty">
          <span className="ai-mark" aria-hidden="true">
            <Icon name="sparkle" size={26} />
          </span>
          <h2>No {kind} report yet</h2>
          <p>
            {!aiOn
              ? "AI reports are switched off, so no new reports are written."
              : kind === "weekly"
                ? "A report on last week is written every Monday at 9:00."
                : scopeId === null
                  ? "An overview of last month, comparing all the branches, is written on the 1st of every month at 9:00."
                  : "A report on last month is written on the 1st of every month at 9:00."}
            {canMake && " Press MAKE REPORTS to write the latest one now."}
          </p>
        </div>
      ) : rowLoading && !row ? (
        <div className="air-sheet air-ghost" aria-busy="true" />
      ) : row ? (
        <ReportSheet row={row} scopeName={nameOf(scopeId)} sheetRef={sheetRef} />
      ) : null}
    </section>
  );
}
