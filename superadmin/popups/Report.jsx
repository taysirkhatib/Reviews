import { useState } from "react";
import { ask } from "../lib/api";
import { refresh } from "../lib/ask";
import { useDays, useReports, useShop } from "../lib/data";
import { lastPeriod, periodText, readersText } from "../lib/reports";
import { cost, plural } from "../lib/text";
import { Field, Group, Seg } from "../ui/Form";
import { Empty, Facts } from "../ui/Parts";
import { openPopup, Popup, useClose, useWork } from "../ui/Popup";
import Select from "../ui/Select";
import WorkButton from "../ui/WorkButton";

// The reports of a shop that failed in the last two weeks, once more, each for its own time. asked(): the work has begun
export const AGAIN_DAYS = 14;
export const TryAgain = ({ shop, kind = "line small", asked }) => (
  <WorkButton
    kind={kind}
    need="full"
    work={async () => {
      const { error } = await ask("ai-report", { action: "again", shop: shop.id });
      if (!error) asked?.();
      return error;
    }}
    done="Writing it again, ready in a minute or two"
  >
    Try again<span className="sr">, {shop.name}</span>
  </WorkButton>
);

// AN AI REPORT BY HAND, of the last full week or month: for one branch, or for each of them (and the whole shop, monthly).
// written(kind, branches): they were asked for, and are ready in a minute or two
export const openMakeReport = (shop, written) => openPopup(<MakeReport shop={shop} written={written} />);
function MakeReport({ shop, written }) {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const [kind, setKind] = useState("weekly");
  const [which, setWhich] = useState("each"); // "each", a branch's id, or "all" (the whole shop)
  const each = useShop(shop).data?.ai.each;
  const days = useDays(shop).data?.rows;
  const old = useReports(shop).data;

  const [from, to] = lastPeriod(kind);
  const open = shop.branches.filter((b) => b.open);
  const rated = days && new Set(days.filter(([, day]) => day >= from && day <= to).map(([branch]) => branch));
  const whole = kind === "monthly" && open.length > 1;
  const names = [...open.map((b) => [b.id, b.name]), ...(whole ? [["all", "Whole shop"]] : [])];
  const list = which === "each" ? names.map(([id]) => id) : [which];
  const branches = list.map((id) => (id === "all" ? null : id)); // as the reports are kept
  const empty = rated && !list.some((id) => (id === "all" ? rated.size : rated.has(id)));
  const replaced = (old || []).filter((r) => r.kind === kind && r.from === from && !r.error && branches.includes(r.branch)).length;

  const write = () =>
    run(async () => {
      const { error } = await ask("ai-report", { shop: shop.id, kind, scope: which === "each" ? "all" : "one", branch_id: which === "each" || which === "all" ? null : which, force: true });
      if (error) return error;
      refresh();
      close();
      written(kind, branches);
    });
  return (
    <Popup title="Make a report" yes={list.length > 1 ? `Write ${list.length} reports` : "Write it"} off={busy || !rated || empty} why={problem} onSubmit={write}>
      <Group label="Time">
        <Seg
          label="Time"
          value={kind}
          onChange={(next) => {
            setKind(next);
            setWhich("each");
          }}
          options={[
            ["weekly", "Last week"],
            ["monthly", "Last month"],
          ]}
        />
      </Group>
      {open.length > 1 && (
        <Field label="For">
          <Select value={which} onChange={setWhich} options={[["each", whole ? "Every branch and the whole shop" : "Every branch"], ...names]} />
        </Field>
      )}
      {empty ? (
        <Empty>No reviews in that time.</Empty>
      ) : (
        <Facts
          rows={[
            ["Dates", periodText(kind, from, to)],
            replaced > 0 && ["Replaces", plural(replaced, "report")],
            each > 0 && ["Cost", cost(list.length * each).replace(/^\$/, "about $$")],
            ["Read by", readersText(shop, branches)],
          ]}
        />
      )}
    </Popup>
  );
}
