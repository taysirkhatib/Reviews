import { useEffect, useState } from "react";
import Icon from "../../../../ui/Icon";
import { onOptionKeys, PickerButton, PopOption, PopoverPanel, useFocusChosen, usePopover } from "../../../shell/Popover";

const SEARCH_FROM = 7; // a search box once there are this many branches

// "2026-11-23" → a local Date (a date-only string read with new Date() would be UTC, a day off in some zones)
const dayOf = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const yearOf = (row) => Number(row.period_start.slice(0, 4));
const monthName = (date, style = "short") => date.toLocaleDateString([], { month: style });

// "Nov 23 – 29, 2026" / "Nov 30 – Dec 6, 2026" (a week), "November 2026" (a month)
export function periodText(row, kind) {
  const start = dayOf(row.period_start);
  if (kind === "monthly") return `${monthName(start, "long")} ${start.getFullYear()}`;
  const end = dayOf(row.period_end);
  const to = start.getMonth() === end.getMonth() ? end.getDate() : `${monthName(end)} ${end.getDate()}`;
  return `${monthName(start)} ${start.getDate()} – ${to}, ${end.getFullYear()}`;
}

// Arrow keys in a grid: left / right go to the option before / after, up / down to the nearest option in the
// row above / below; Home / End to the ends.
function onGridKeys(event) {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  const vertical = event.key === "ArrowUp" || event.key === "ArrowDown";
  if (!step && !vertical && event.key !== "Home" && event.key !== "End") return;
  const options = [...event.currentTarget.querySelectorAll('[role="option"]:not(:disabled)')];
  if (!options.length) return;
  event.preventDefault();
  const at = options.indexOf(document.activeElement);
  let next = options[0];
  if (event.key === "End") next = options[options.length - 1];
  else if (at >= 0 && step) next = options[Math.min(options.length - 1, Math.max(0, at + step))];
  else if (at >= 0 && vertical) {
    const box = (el) => el.getBoundingClientRect();
    const me = box(options[at]);
    const down = event.key === "ArrowDown";
    const others = options.filter((o) => (down ? box(o).top > me.top + 4 : box(o).top < me.top - 4));
    if (!others.length) return;
    const tops = others.map((o) => box(o).top);
    const rowTop = down ? Math.min(...tops) : Math.max(...tops);
    const centre = me.left + me.width / 2;
    const distance = (o) => Math.abs(box(o).left + box(o).width / 2 - centre);
    next = others.filter((o) => Math.abs(box(o).top - rowTop) < 4).sort((a, b) => distance(a) - distance(b))[0];
  }
  next.focus();
}

// PERIOD (AI REPORTS): which report to show. ‹ › step to the older / newer one; the button opens a calendar of
// the reports: "Latest report" on top, a tab per year once there are two, then the year's weeks (a row per
// month, newest month first) or its months (Jan–Dec). A green dot marks the latest. Years of weekly reports stay
// one short panel.
// reports: this branch's reports of `kind`, newest first; value: the one shown; onChange(report).
export function PeriodPicker({ kind, reports, value, onChange }) {
  const pop = usePopover({ align: "left" });
  useFocusChosen(pop);
  const at = Math.max(0, reports.findIndex((r) => r.id === value?.id));
  const shown = reports[at];
  const older = reports[at + 1] || null;
  const newer = at > 0 ? reports[at - 1] : null;
  const latest = reports[0];
  const years = [...new Set(reports.map(yearOf))]; // newest first
  const [year, setYear] = useState(() => yearOf(shown));

  useEffect(() => {
    if (pop.open) setYear(yearOf(shown)); // each time it opens: the year of the report shown
  }, [pop.open]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (row) => {
    onChange(row);
    pop.close();
  };
  const inYear = reports.filter((r) => yearOf(r) === year);
  const cell = (row, text) => (
    <button
      key={row.id}
      type="button"
      role="option"
      aria-selected={row.id === shown.id}
      aria-label={`${periodText(row, kind)}${row.id === latest.id ? ", latest" : ""}`}
      title={periodText(row, kind)}
      tabIndex={row.id === shown.id ? 0 : -1}
      className={["air-cell", row.id === shown.id && "selected", row.id === latest.id && "latest"].filter(Boolean).join(" ")}
      onClick={() => pick(row)}
    >
      {text}
    </button>
  );

  let grid;
  if (kind === "monthly") {
    const byMonth = new Map(inYear.map((r) => [dayOf(r.period_start).getMonth(), r]));
    grid = (
      <div className="air-months">
        {Array.from({ length: 12 }, (_, m) => {
          const name = monthName(new Date(year, m, 1));
          const row = byMonth.get(m);
          return row ? cell(row, name) : (
            <button key={m} type="button" className="air-cell" disabled aria-label={`${name}: no report`}>
              {name}
            </button>
          );
        })}
      </div>
    );
  } else {
    const months = new Map(); // month → its weeks, oldest first (reports come newest first)
    inYear.forEach((r) => {
      const m = dayOf(r.period_start).getMonth();
      months.set(m, [r, ...(months.get(m) || [])]);
    });
    grid = (
      <div className="air-weeks">
        {[...months].map(([m, weeks]) => (
          <div className="air-wrow" key={m} role="group" aria-label={monthName(new Date(year, m, 1), "long")}>
            <b aria-hidden="true">{monthName(new Date(year, m, 1))}</b>
            <div className="air-wchips">
              {weeks.map((r) => cell(r, `${dayOf(r.period_start).getDate()}–${dayOf(r.period_end).getDate()}`))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="air-step" role="group" aria-label="Period">
      <button
        type="button"
        className="air-step-btn"
        disabled={!older}
        aria-label={older ? `Older report: ${periodText(older, kind)}` : "No older report"}
        title={older ? periodText(older, kind) : undefined}
        onClick={() => onChange(older)}
      >
        <Icon name="chevronLeft" size={16} />
      </button>
      <PickerButton pop={pop} icon="calendar" label="Period" value={periodText(shown, kind)} active={shown.id !== latest.id} />
      <button
        type="button"
        className="air-step-btn"
        disabled={!newer}
        aria-label={newer ? `Newer report: ${periodText(newer, kind)}` : "No newer report"}
        title={newer ? periodText(newer, kind) : undefined}
        onClick={() => onChange(newer)}
      >
        <Icon name="chevronRight" size={16} />
      </button>
      {pop.open && (
        <PopoverPanel pop={pop} title="Period" className="air-period-pop">
          <div role="listbox" aria-label={kind === "monthly" ? "Monthly reports" : "Weekly reports"} onKeyDown={onGridKeys}>
            <PopOption
              selected={shown.id === latest.id}
              onPick={() => pick(latest)}
              dot="open"
              title="Latest report"
              hint={periodText(latest, kind)}
            />
            <div className="air-years">
              {years.length > 1 ? (
                years.map((y) => (
                  <button key={y} type="button" className="air-year" aria-pressed={y === year} onClick={() => setYear(y)}>
                    {y}
                  </button>
                ))
              ) : (
                <b className="air-year-one">{year}</b>
              )}
              <span className="air-count">
                {inYear.length} {inYear.length === 1 ? "report" : "reports"}
              </span>
            </div>
            {grid}
          </div>
        </PopoverPanel>
      )}
    </div>
  );
}

// BRANCH (AI REPORTS, admins of a company with several branches): "All branches" (the monthly company overview;
// greyed out on Weekly, which has none) or one branch. value: a branch id, or null for All branches.
export function ReportBranchPicker({ branches, value, allowCompany, onChange }) {
  const pop = usePopover({ align: "left" });
  useFocusChosen(pop);
  const [query, setQuery] = useState("");
  const current = branches.find((b) => b.id === value);

  useEffect(() => {
    if (pop.open) setQuery("");
  }, [pop.open]);

  const pick = (id) => {
    onChange(id);
    pop.close();
  };
  const q = query.trim().toLowerCase();
  const shown = q ? branches.filter((b) => b.name.toLowerCase().includes(q) || (b.code || "").includes(q)) : branches;

  return (
    <>
      <PickerButton pop={pop} icon={current ? "pin" : "layers"} label="Branch" value={current ? current.name : "All branches"} />
      {pop.open && (
        <PopoverPanel pop={pop} title="Branch" className="branch-pop">
          {branches.length >= SEARCH_FROM && (
            <label className="pop-search">
              <Icon name="search" size={15} />
              <input
                type="search"
                placeholder="Find a branch"
                aria-label="Find a branch"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => event.key === "ArrowDown" && pop.panel.current?.querySelector('[role="option"]:not(:disabled)')?.focus()}
              />
            </label>
          )}
          <div className="pop-list" role="listbox" aria-label="Branch" onKeyDown={onOptionKeys}>
            {!q && (
              <>
                <PopOption
                  selected={!current}
                  disabled={!allowCompany}
                  onPick={() => pick(null)}
                  icon="layers"
                  title="All branches"
                  hint={allowCompany ? "Company overview, every branch compared" : "Monthly reports only"}
                />
                <div className="pop-sep" role="presentation" />
              </>
            )}
            {shown.map((branch) => (
              <PopOption
                key={branch.id}
                selected={branch.id === value}
                onPick={() => pick(branch.id)}
                dot={branch.active ? "open" : "closed"}
                title={branch.name}
                tag={branch.is_default ? "Main" : branch.active ? null : "Closed"}
                tagTone={branch.active ? undefined : "muted"}
                hint={branch.active ? "Taking ratings" : "Closed · its reports are kept"}
              />
            ))}
            {!shown.length && <p className="pop-empty">No branch matches “{query}”.</p>}
          </div>
        </PopoverPanel>
      )}
    </>
  );
}
