import { change } from "../lib/ask";
import { useAi } from "../lib/data";
import { at, DAY_MONTH, inDays, monthOf, shift, show, today } from "../lib/days";
import { can } from "../lib/me";
import { lastMonths, openBranches, runningTotal } from "../lib/shops";
import { cost, num, plural } from "../lib/text";
import { Figures, FigureShapes, VisBars, VisDots, VisLine } from "../ui/Figures";
import LiveSwitch from "../ui/LiveSwitch";
import { Card, Head, ShopLogo, Waiting, Who } from "../ui/Parts";
import { ShopLink } from "../ui/ShopLink";
import Table from "../ui/Table";
import { toast } from "../ui/Toast";
import MonthBars from "./MonthBars";

// AI USE: how many reports were written, what they cost, and which shops get them
const NONE = [0, 0]; // how many, their cost
export async function turnAi(shop, on) {
  const { error } = await change("superadmin_save", { shop: shop.id, part: "ai", changes: { ai_reports: { enabled: on } } });
  if (!error) toast(`AI reports are ${on ? "on" : "off"} for ${shop.name}`);
  return error;
}
// weekly on Mondays, monthly on the 1st (run_ai_reports in 002_ai_reports_shops.sql)
function nextReports() {
  let day = inDays(1);
  while (at(day).getDay() !== 1 && !day.endsWith("-01")) day = shift(day, 1);
  return day;
}

export default function AiUse({ shops }) {
  const { data, error } = useAi();
  const next = nextReports();
  if (!data) {
    return (
      <>
        <Head title="AI use" />
        {error ? <Waiting error={error} /> : <FigureShapes />}
      </>
    );
  }
  const months = lastMonths(6);
  const of = (m) => data.months[m] || NONE;
  const [written, spent] = of(monthOf(today()));
  const its = (shop) => data.shops[shop.id] || NONE;
  const active = shops.filter((s) => s.status === "active").sort((a, b) => its(b)[0] - its(a)[0] || a.name.localeCompare(b.name));
  return (
    <>
      <Head title="AI use" />
      <Figures
        id="ai"
        cells={[
          { name: "Reports", value: num(written), note: `this month, ${num(of(months.at(-2))[0])} last month`, icon: "report", vis: <VisBars values={months.map((m) => of(m)[0])} />, main: true },
          { name: "Cost", value: cost(spent), note: data.each ? `this month, ${cost(data.each)} a report` : "this month", icon: "tag", vis: <VisLine values={runningTotal(months, (m) => of(m)[1])} /> },
          { name: "Shops with AI on", value: num(active.filter((s) => s.ai.on).length), note: `of ${plural(active.length, "active shop")}`, icon: "spark", vis: <VisDots states={active.map((s) => (s.ai.on ? "active" : "off")).sort()} /> },
          { name: "Next reports", value: show(next, DAY_MONTH), note: next.endsWith("-01") ? "Monthly, at 9:00" : "Weekly, at 9:00", icon: "calendar" },
        ]}
      />
      <div className="main-side">
        <Card className="flush" title="By shop">
          <Table
            className="open thirds"
            empty="No active shop yet."
            columns={[["Shop"], ["Branches", "n mid"], ["Reports", "n"], ["Cost", "n"], ["AI reports", "end"]]}
            rows={active.map((shop) => ({
              key: shop.id,
              cells: [
                <Who pic={<ShopLogo shop={shop} size={32} />} first={<ShopLink shop={shop} section="reports" />} />,
                num(openBranches(shop)),
                num(its(shop)[0]),
                cost(its(shop)[1]),
                <LiveSwitch on={shop.ai.on} save={(on) => turnAi(shop, on)} disabled={!can("full")} label={`AI reports for ${shop.name}`} />,
              ],
            }))}
          />
        </Card>
        <Card title="Reports by month">
          <MonthBars months={months} of={(m) => of(m)[0]} label="Reports by month" second="Reports" read={(p) => `${plural(p.v, "report")}, ${cost(of(p.key)[1])}`} height={220} />
        </Card>
      </div>
    </>
  );
}
