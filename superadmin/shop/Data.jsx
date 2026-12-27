import { useState } from "react";
import { change } from "../lib/ask";
import { KEEP_CHOICES, keepLabel } from "../lib/choices";
import { useBackups, useCount } from "../lib/data";
import { addMonths, inDays, shift, show, today, when } from "../lib/days";
import { exportReviews, exportShop } from "../lib/exports";
import { can } from "../lib/me";
import { branchName } from "../lib/shops";
import { num, plural } from "../lib/text";
import { openRestore } from "../popups/Restore";
import { Field, Seg } from "../ui/Form";
import { Button, Card, Facts } from "../ui/Parts";
import { confirm } from "../ui/Popup";
import Select from "../ui/Select";
import WorkButton from "../ui/WorkButton";
import { changedBy, SaveBar, useDraft, useSettings } from "./draft";
import { BranchPick, PartHead } from "./parts";

// SETTINGS > DATA: how long reviews are kept, clearing some of them, everything to download, and the backups
const BACK_DAYS = 14; // a cleared review can come back this long, and backups are kept this long (007_superadmin_health.sql)

export default function Data({ shop, shops }) {
  const { data, settings, waiting } = useSettings(shop);
  return (
    <>
      <PartHead shop={shop} section="data">
        {changedBy(data?.changed.data)}
      </PartHead>
      {waiting || (
        <div className="halves">
          <div className="col">
            <Keep shop={shop} data={data} months={settings.months} />
            <Clear shop={shop} settings={settings} last={data.cleared} />
          </div>
          <div className="col">
            {can("full") && (
              <Card title="Export">
                <p>Everything this shop owns: reviews, comments, names and phone numbers, branches and settings.</p>
                <p>
                  <WorkButton kind="line" icon="download" work={() => exportShop(shop)} done="Downloaded">
                    Export all its data
                  </WorkButton>
                </p>
              </Card>
            )}
            <Backups shop={shop} shops={shops} />
          </div>
        </div>
      )}
    </>
  );
}

// ── how long they are kept ──
function Keep({ shop, data, months: saved }) {
  const draft = useDraft({
    shop,
    part: "data",
    saved: { months: saved },
    at: data.now,
    send: ({ months: kept }) => ({ retention: { months: kept } }),
    // the ones that are too old go tonight: asked first
    ask: (_, save) => {
      if (!gone) return false;
      confirm({
        title: `Delete ${plural(gone, "review")}?`,
        text: `The ones from before ${show(cut)} are deleted tonight and can't come back.`,
        yes: "Save and delete",
        red: true,
        work: async () => void save(),
      });
      return true;
    },
  });
  const { months } = draft.v;
  const cut = addMonths(today(), -months);
  const { data: old } = useCount(shop, null, shift(cut, -1), "all", months > 0 && months !== saved);
  const gone = months > 0 && months !== saved ? old : 0;
  return (
    <Card title="Keep reviews for">
      <fieldset className="col" disabled={draft.locked}>
        <Seg label="Keep reviews for" value={months} onChange={(n) => draft.set({ months: n })} options={KEEP_CHOICES.map((n) => [n, keepLabel(n)])} />
      </fieldset>
      {gone ? (
        <p className="note red">
          {gone === 1 ? "1 review is" : `${num(gone)} reviews are`} from before {show(cut)}: {gone === 1 ? "it" : "they"} would be deleted tonight.
        </p>
      ) : (
        <Facts
          rows={[
            ["Kept now", plural(data.kept.n, "review")],
            ["Older ones", months ? "Deleted every night" : "Never deleted"],
          ]}
        />
      )}
      <SaveBar draft={{ ...draft, bad: gone === undefined ? "Counting the old ones…" : "" }} />
    </Card>
  );
}

// ── clearing: the old ones, or the ones of the last days ──
const SPANS = { day: ["1 day", () => inDays(-1)], week: ["1 week", () => inDays(-7)], month: ["1 month", () => addMonths(today(), -1)], year: ["1 year", () => addMonths(today(), -12)] };
function Clear({ shop, settings, last }) {
  const [way, setWay] = useState("old");
  const [span, setSpan] = useState("year");
  const [branch, setBranch] = useState("all");
  const cut = SPANS[span][1]();
  const [from, to] = way === "old" ? [null, cut] : [shift(cut, 1), today()];
  const { data: n, error } = useCount(shop, from, to, branch);
  const range = { from, to, branch: branch === "all" ? null : branch };
  const time = !from ? `until ${show(to)}` : from === to ? "from today" : `from ${show(from)} to today`;

  const ask = () =>
    confirm({
      title: "Clear these reviews?",
      text: `${plural(n, "review")}, ${time}${range.branch ? `, ${branchName(shop, branch)}` : ""}. They leave the shop's site at once. You can restore them for ${BACK_DAYS} days.`,
      word: shop.name,
      yes: "Clear reviews",
      red: true,
      work: async () => (await change("superadmin_clear_reviews", { shop: shop.id, from_day: from, to_day: to, branch: range.branch, typed: shop.name })).error,
      done: "Reviews cleared",
    });
  return (
    <Card title="Clear reviews">
      <Seg
        label="Which reviews"
        value={way}
        onChange={setWay}
        options={[
          ["old", "Older than"],
          ["last", "From the last"],
        ]}
      />
      <div className="grid2">
        <Field label="Time">
          <Select value={span} onChange={setSpan} options={Object.entries(SPANS).map(([id, [name]]) => [id, name])} />
        </Field>
        <Field label="Branch">
          <BranchPick shop={shop} value={branch} onChange={setBranch} />
        </Field>
      </div>
      <p>
        {error ||
          (n === undefined ? (
            "Counting…"
          ) : n ? (
            <>
              <b>{plural(n, "review")}</b>, {time}
            </>
          ) : (
            "No reviews in that time."
          ))}
      </p>
      {can("full") && (
        <p className="acts">
          <WorkButton kind="line" icon="download" disabled={!n} work={() => exportReviews(shop, settings, { ...range, why: "the reviews to clear" })} done="Downloaded">
            Download them first
          </WorkButton>
          <Button kind="line danger" disabled={!n} onClick={ask}>
            Clear them
          </Button>
        </p>
      )}
      {last && (
        <p className="soft">
          Last cleared {when(last.at).replace(/^[TY]/, (c) => c.toLowerCase())}: {last.more}
        </p>
      )}
    </Card>
  );
}

// ── backups ──
function Backups({ shop, shops }) {
  const { data } = useBackups();
  const mine = data?.filter((b) => b.shops.includes(shop.id)) || [];
  return (
    <Card title="Backups">
      <Facts
        rows={[
          ["Last backup", mine.length ? when(mine[0].at) : data && "The first one is made tonight"],
          ["Kept for", `${BACK_DAYS} nights`],
        ]}
      />
      {can("full") && (
        <p>
          <Button kind="line" icon="undo" disabled={!mine.length} onClick={() => openRestore(shops, shop)}>
            Restore this shop
          </Button>
        </p>
      )}
    </Card>
  );
}
