// LOADING PLACEHOLDERS shaped like the real content, with a soft shimmer (off for reduced motion).
// They reuse the real layout classes (.kpis, .grid, .panel, .cal-grid) so nothing jumps when data arrives.

export function Bone({ w = "100%", h = 12, r = 8, style }) {
  return <span className="sk" style={{ width: w, height: h, borderRadius: r, ...style }} />;
}

function Rows({ rows, cols }) {
  return (
    <div className="sk-rows">
      {Array.from({ length: rows }, (_, row) => (
        <div className="sk-row" key={row} style={{ gridTemplateColumns: `1.4fr repeat(${cols - 2}, 1fr) 2.6fr` }}>
          {Array.from({ length: cols }, (_, col) => (
            <Bone key={col} h={11} w={col === cols - 1 ? `${55 + ((row * 17) % 40)}%` : "72%"} />
          ))}
        </div>
      ))}
    </div>
  );
}

// A full-width panel with a title, a filter row and table rows (Reviews, Follow-up).
export function TableSkeleton({ rows = 7, cols = 5 }) {
  return (
    <section className="panel full panel-gap" role="status" aria-label="Loading">
      <Bone w={120} h={10} />
      <div className="sk-filters">
        <Bone w={140} h={34} r={999} />
        <Bone w={220} h={34} r={999} />
        <Bone w={170} h={34} r={999} />
      </div>
      <Rows rows={rows} cols={cols} />
    </section>
  );
}

// KPI cards, trend chart, spread, by category and the latest comments.
export function OverviewSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <div className="kpis">
        {[0, 1, 2, 3].map((i) => (
          <div className="kpi" key={i}>
            <Bone w={90} h={9} />
            <Bone w={70} h={34} style={{ margin: "14px 0 10px" }} />
            <Bone w={110} h={9} />
          </div>
        ))}
      </div>
      <div className="grid">
        <section className="panel trend">
          <Bone w={120} h={10} />
          <Bone h={230} r={12} style={{ marginTop: 22 }} />
        </section>
        <section className="panel">
          <Bone w={120} h={10} />
          {[0, 1, 2, 3, 4].map((i) => (
            <Bone key={i} h={8} style={{ marginTop: 18 }} />
          ))}
        </section>
        <section className="panel">
          <Bone w={110} h={10} />
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ marginTop: 18 }}>
              <Bone w="60%" h={9} />
              <Bone h={8} style={{ marginTop: 8 }} />
            </div>
          ))}
        </section>
        <section className="panel full">
          <Bone w={150} h={10} />
          <Rows rows={4} cols={3} />
        </section>
      </div>
    </div>
  );
}

// A month of day cards (Calendar).
export function CalendarSkeleton() {
  return (
    <div className="cal-grid" role="status" aria-label="Loading">
      {Array.from({ length: 35 }, (_, i) => (
        <div className="cal-day sk-day" key={i}>
          <Bone w={22} h={12} />
          <Bone w={58} h={26} style={{ margin: "6px 0 4px" }} />
          <Bone w="80%" h={8} />
          <Bone w="70%" h={8} />
        </div>
      ))}
    </div>
  );
}

// The right placeholder for a dashboard tab.
export default function DashboardSkeleton({ view }) {
  if (view === "overview") return <OverviewSkeleton />;
  return <TableSkeleton cols={view === "followup" ? 6 : 5} />;
}
