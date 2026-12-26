import { SEGMENTS } from "../lib/choices";
import { useCustomers } from "../lib/data";
import { dayOf, show } from "../lib/days";
import { can } from "../lib/me";
import { usePick } from "../lib/picks";
import { useLast, useSettled } from "../lib/settle";
import { branchName, isKept } from "../lib/shops";
import { num, same } from "../lib/text";
import { openCustomer, openExportCustomers } from "../popups/Customer";
import { Search } from "../ui/Form";
import { Figures, FigureShapes } from "../ui/Figures";
import { Button, Card, Face, Head, Mark, Pair, starred, Waiting } from "../ui/Parts";
import Select from "../ui/Select";
import Table, { Pager, PAGE_SIZE } from "../ui/Table";

// CUSTOMERS of every shop, in segments. The database finds, sorts and counts them; one page of them comes here
const STARS = [["", "Any average"], ["high", "4 stars or more"], ["mid", "3 to 4 stars"], ["low", "Under 3 stars"]];
const SEEN = [["", "Any last visit"], ["week", "Last 7 days"], ["month", "Last 30 days"], ["quarter", "Last 90 days"], ["old", "Over 90 days ago"]];
export const NO_FILTER = { segment: "", shop: "", branch: "", stars: "", seen: "", q: "" };

export default function Customers({ shops }) {
  const [filters, setFilters] = usePick("customers/filters", NO_FILTER);
  const [sort, setSort] = usePick("customers/sort", "-last");
  const [page, setPage] = usePick("customers/page", 0);
  const q = useSettled(filters.q);
  const { data: fresh, error } = useCustomers({ ...filters, q }, sort, page * PAGE_SIZE, PAGE_SIZE);
  const data = useLast(fresh);
  const kept = shops.filter(isKept);
  const shop = kept.find((s) => s.id === filters.shop);
  const phones = can("full");
  const pick = (part) => (value) => {
    setFilters({ ...filters, [part]: value, ...(part === "shop" && { branch: "" }) });
    setPage(0);
  };

  return (
    <>
      <Head title="Customers">
        <Button kind="line" icon="download" need="full" disabled={!kept.some((s) => s.n)} onClick={() => openExportCustomers(shops, shop)}>
          Export CSV
        </Button>
      </Head>
      {data ? <Segments counts={data.counts} on={filters.segment} pick={pick("segment")} /> : !error && <FigureShapes count={6} />}
      <Card className="flush">
        <div className="bar filters">
          <Select label="Shop" value={filters.shop} onChange={pick("shop")} options={[["", "All shops"], ...kept.map((s) => [s.id, s.name])]} />
          <Select label="Branch" value={filters.branch} onChange={pick("branch")} disabled={!shop} options={[["", "All branches"], ...(shop?.branches || []).map((b) => [b.id, b.name])]} />
          <Select label="Average" value={filters.stars} onChange={pick("stars")} options={STARS} />
          <Select label="Last visit" value={filters.seen} onChange={pick("seen")} options={SEEN} />
          <Search label={phones ? "Search a name or number" : "Search a name"} value={filters.q} onChange={pick("q")} />
          <Button kind="text" disabled={same(filters, NO_FILTER)} onClick={() => (setFilters(NO_FILTER), setPage(0))}>
            Clear
          </Button>
        </div>
        {data ? (
          <>
            <Table
              className="open cust"
              empty={data.counts.all || !same(filters, NO_FILTER) ? "No customer fits these filters." : "Nobody left a phone number yet."}
              sort={{ by: sort, set: (by) => (setSort(by), setPage(0)) }}
              columns={[["Customer", "", "name"], ...(phones ? [["Phone"]] : []), ["Shop"], ["Visits", "n", "visits"], ["Average", "n", "average"], ["Last visit", "", "last"], ["Segment", "state far"]]}
              rows={data.rows.map((c) => {
                const its = shops.find((s) => s.id === c.shop);
                return {
                  key: c.id,
                  cells: [
                    <span className="who">
                      <Face name={c.name} />
                      <button type="button" className="link" onClick={() => openCustomer(c, its)}>
                        <b>{c.name || "No name"}</b>
                      </button>
                    </span>,
                    ...(phones ? [c.phone] : []),
                    <Pair first={its?.name} second={its && branchName(its, c.branch)} />,
                    num(c.visits),
                    starred(c.average),
                    show(dayOf(c.last)),
                    <Mark state={c.segment}>
                      {SEGMENTS[c.segment][0]}
                    </Mark>,
                  ],
                };
              })}
            />
            <Pager page={page} total={data.n} onPage={setPage} />
          </>
        ) : (
          <div className="pad">
            <Waiting error={error} count={10} />
          </div>
        )}
      </Card>
    </>
  );
}

const Segments = ({ counts, on, pick }) => (
  <Figures
    id="customers"
    className="choose"
    label="Segments"
    cells={[["", "All customers", "In every segment"], ...Object.entries(SEGMENTS).map(([id, [name, text]]) => [id, name, text])].map(([id, name, note]) => {
      const n = counts[id || "all"];
      return { name, note, value: num(n), className: id || "all", onClick: () => pick(id), pressed: on === id, part: counts.all ? n / counts.all : 0 };
    })}
  />
);
