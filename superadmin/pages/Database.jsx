import { useEffect } from "react";
import { change, refresh } from "../lib/ask";
import { removeLogos } from "../lib/api";
import { useBackups, useDatabase } from "../lib/data";
import { monthOf, today, when } from "../lib/days";
import { can } from "../lib/me";
import { usePick } from "../lib/picks";
import { lastMonths } from "../lib/shops";
import { num, plural, size, sum } from "../lib/text";
import { openRestore } from "../popups/Restore";
import { Figures, FigureShapes, VisDots, VisLine, VisRing } from "../ui/Figures";
import { BarRows, Button, Card, Empty, Head, Pair, ShopLogo, Waiting, Who } from "../ui/Parts";
import Table from "../ui/Table";
import WorkButton from "../ui/WorkButton";
import MonthBars from "./MonthBars";

// DATABASE & STORAGE: how much room everything takes, and the backups
const MB = 1024 * 1024;
export const backUp = async () => (await change("superadmin_back_up")).error;

export default function Database({ shops }) {
  const { data, error } = useDatabase();
  const backups = useBackups();
  // logos no shop and no backup uses any more
  const old = data?.files.old;
  useEffect(() => {
    if (old?.length && can("full")) removeLogos(old).then((done) => done.error || refresh());
  }, [old]);

  const header = (
    <Head title="Database & storage">
      <WorkButton need="full" work={backUp} done="Backup saved">
        Back up now
      </WorkButton>
    </Head>
  );
  if (!data) {
    return (
      <>
        {header}
        {error ? <Waiting error={error} /> : <FigureShapes />}
      </>
    );
  }
  const months = lastMonths(12);
  const bytesOf = (m) => (m === monthOf(today()) ? data.bytes : data.months[m]); // (the kept ones are from the night)
  const sizes = months.map(bytesOf).filter(Boolean);
  const [last] = backups.data || [];
  const rows = shops.map((shop) => ({ shop, bytes: data.shops[shop.id] || 0 })).sort((a, b) => b.bytes - a.bytes);
  return (
    <>
      {header}
      <Figures
        id="database"
        cells={[
          { name: "Database", value: size(data.bytes), note: `${((data.bytes / data.limit) * 100).toFixed(1)}% of ${size(data.limit)}`, icon: "database", vis: <VisRing part={data.bytes / data.limit} />, main: true },
          { name: "Logos and pictures", value: size(data.files.bytes || 0), note: `${plural(data.files.n || 0, "file")}, of ${size(data.files.limit)}`, icon: "palette", vis: <VisRing part={(data.files.bytes || 0) / data.files.limit} /> },
          { name: "Rows", value: num(sum(data.tables, (t) => t.rows)), note: `in ${data.tables.length} tables`, icon: "list", vis: sizes.length > 1 && <VisLine values={sizes} /> },
          {
            name: "Last backup",
            value: last ? when(last.at) : "None yet",
            note: last ? `${size(last.size)}, ${kindOf(last, shops).toLowerCase() || "every night"}` : "The first one is made tonight",
            icon: "check",
            vis: backups.data && <VisDots states={backups.data.map(() => "active")} />,
          },
        ]}
      />
      <div className="main-side">
        <Card title="Database size">
          <MonthBars months={months} of={(m) => (bytesOf(m) ? bytesOf(m) / MB : null)} label="Database size by month" second="Size" read={(p) => size(p.v * MB)} tick={(t) => `${num(t)} MB`} height={220} />
        </Card>
        <Card title="Space by shop">
          {rows.length ? (
            <BarRows rows={rows.map(({ shop, bytes }) => ({ id: shop.id, name: <Who pic={<ShopLogo shop={shop} size={26} />} first={shop.name} />, part: rows[0].bytes ? bytes / rows[0].bytes : 0, value: bytes ? size(bytes) : "–" }))} />
          ) : (
            <Empty>No shop yet.</Empty>
          )}
        </Card>
      </div>
      <div className="halves">
        <Card className="flush" title="Tables">
          <Table columns={[["Table"], ["Rows", "n"], ["Size", "n"]]} rows={data.tables.map((t) => ({ key: t.table, cells: [<Pair first={t.name} second={t.table} />, num(t.rows), size(t.bytes)] }))} />
        </Card>
        <Backups shops={shops} backups={backups} />
      </div>
    </>
  );
}

const kindOf = (backup, shops) =>
  backup.kind === "hand" ? "By hand" : backup.kind === "before" ? `${shops.find((s) => s.id === backup.shops[0])?.name || "A shop"}, before restoring it` : "";

const FIRST = 9;
function Backups({ shops, backups: { data, error } }) {
  const [all, setAll] = usePick("database/backups", false);
  if (!data) {
    return (
      <Card title="Backups">
        <Waiting error={error} count={6} />
      </Card>
    );
  }
  const shown = all ? data : data.slice(0, FIRST);
  return (
    <Card className="flush" title="Backups">
      <Table
        className="beside"
        empty="The first one is made tonight."
        columns={[["Made"], ["Size", "n"], ["", "end"]]}
        rows={shown.map((b) => ({
          key: b.at,
          cells: [
            <Pair first={when(b.at)} second={kindOf(b, shops)} />,
            size(b.size),
            <Button kind="line small" need="full" onClick={() => openRestore(shops, b.kind === "before" ? shops.find((s) => s.id === b.shops[0]) : undefined, b.at)}>
              Restore a shop
            </Button>,
          ],
        }))}
      />
      <footer className="pager">
        <span>Every night, kept for 14 days</span>
        {data.length > shown.length && (
          <Button kind="text" onClick={() => setAll(true)}>
            Show all {data.length}
          </Button>
        )}
      </footer>
    </Card>
  );
}
