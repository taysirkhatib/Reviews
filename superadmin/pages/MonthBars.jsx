import { monthName, monthOf, today } from "../lib/days";
import Chart from "../ui/Chart";

// ONE BAR A MONTH: months ["2026-12", …], of(month) its number. This month is lighter: it isn't over yet. `on`: the month that is
// picked, the others are softer; the rest goes to the chart (ui/Chart.jsx)
export default function MonthBars({ months, of, on, onPick, ...chart }) {
  const now = monthOf(today());
  const tone = (m) => (on && on !== now && m !== on ? "soft" : m === now ? "part" : "");
  return (
    <Chart
      first="Month"
      points={months.map((m) => ({ key: m, name: monthName(m), axis: monthName(m, { month: "short" }), v: of(m), tone: tone(m), more: m === now ? "so far" : "" }))}
      onPick={onPick && ((point) => onPick(point.key))}
      {...chart}
    />
  );
}
