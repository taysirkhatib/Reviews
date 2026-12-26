import { useState } from "react";
import { SEGMENTS } from "../lib/choices";
import { useCustomer, useCustomers } from "../lib/data";
import { dayOf, show } from "../lib/days";
import { exportCustomers } from "../lib/exports";
import { can } from "../lib/me";
import { branchName, isKept, kindsOf } from "../lib/shops";
import { num, oneDigit, plural } from "../lib/text";
import { Field } from "../ui/Form";
import { Button, Facts, StarRow, Waiting } from "../ui/Parts";
import { openPopup, Popup, useClose, useWork } from "../ui/Popup";
import { copy } from "../ui/Qr";
import Select from "../ui/Select";
import Table from "../ui/Table";
import { ShopLink } from "../ui/ShopLink";
import { toast } from "../ui/Toast";

// A CUSTOMER: every visit of one phone number in one shop. `customer`: a row of superadmin_customers()
export const openCustomer = (customer, shop) => openPopup(<Customer customer={customer} shop={shop} />);
function Customer({ customer, shop }) {
  const { data, error } = useCustomer(customer.id);
  const { two, ...names } = kindsOf(shop);
  const [segment, about] = SEGMENTS[customer.segment];
  return (
    <Popup
      title={customer.name || "No name"}
      no="Close"
      buttons={
        data?.phone && (
          <Button kind="line" icon="copy" onClick={() => copy(data.phone)}>
            Copy the number
          </Button>
        )
      }
    >
      <Facts
        rows={[
          can("full") && ["Phone", customer.phone],
          ["Shop", <ShopLink key="s" shop={shop} />],
          ["Segment", `${segment}: ${about.toLowerCase()}`],
          data && ["First visit", show(dayOf(data.visits.at(-1).at))],
          ["Visits", num(customer.visits)],
          ["Average", oneDigit(customer.average)],
        ]}
      />
      {data ? (
        <Table
          className="tight visits"
          columns={[["Day"], ["Branch"], ...(two ? [["QR code"]] : []), ["Stars", "n"]]}
          rows={data.visits.map((v, i) => ({ key: i, cells: [show(dayOf(v.at)), branchName(shop, v.branch), ...(two ? [names[v.type] || "–"] : []), <StarRow key="s" value={v.average} size={14} />] }))}
        />
      ) : (
        <Waiting error={error} />
      )}
    </Popup>
  );
}

// Names and phone numbers leave the site only one shop at a time.
export const openExportCustomers = (shops, shop) => openPopup(<ExportCustomers shops={shops.filter((s) => isKept(s) && s.n)} first={shop} />);
function ExportCustomers({ shops, first }) {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const [id, setId] = useState((first || shops[0])?.id);
  const shop = shops.find((s) => s.id === id);
  const { data } = useCustomers({ shop: id }, "-last", 0, 0, Boolean(id));
  const n = data?.counts.all;
  const go = () =>
    run(async () => {
      const wrong = await exportCustomers(shop);
      if (wrong) return wrong;
      close();
      toast("Downloaded");
    });
  return (
    <Popup title="Export customers" yes="Download CSV" off={busy || !n} why={problem} onSubmit={go}>
      <Field label="Shop">
        <Select value={id} onChange={setId} options={shops.map((s) => [s.id, s.name])} />
      </Field>
      <p>
        <b>{n === undefined ? "…" : plural(n, "customer")}</b> with names and phone numbers. The activity log keeps who exported them.
      </p>
    </Popup>
  );
}
