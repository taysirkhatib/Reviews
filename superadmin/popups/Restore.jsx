import { useState } from "react";
import { change, changeLogin } from "../lib/ask";
import { useBackups } from "../lib/data";
import { when } from "../lib/days";
import { isOpen } from "../lib/shops";
import { Field, Group, Seg } from "../ui/Form";
import { Empty, Waiting } from "../ui/Parts";
import { isTyped, openPopup, Popup, TypeName, useClose, useWork } from "../ui/Popup";
import Select from "../ui/Select";
import { toast } from "../ui/Toast";

// ONE SHOP BACK FROM A BACKUP, never the others: what is missing, or everything as it was. The database keeps a copy of the
// shop as it is now first. shops: the list; shop, at: what is chosen when it opens (either may be left out)
export const openRestore = (shops, shop, at) => openPopup(<Restore shops={shops.filter(isOpen)} first={{ shop: shop?.id, at }} />);
function Restore({ shops, first }) {
  const { data, error } = useBackups();
  // (a shop's own copies, made before it was restored, are offered only for that shop)
  const backups = data?.filter((b) => shops.some((s) => b.shops.includes(s.id)));
  if (!backups?.length) {
    return (
      <Popup title="Restore one shop" no="Close">
        {backups ? <Empty>No backup yet. The first one is made tonight.</Empty> : <Waiting error={error} />}
      </Popup>
    );
  }
  const at = first.at || (backups.find((b) => !first.shop || b.shops.includes(first.shop)) || backups[0]).at;
  const inIt = backups.find((b) => b.at === at).shops;
  const shop = inIt.includes(first.shop) ? first.shop : shops.find((s) => inIt.includes(s.id)).id;
  return <RestoreForm shops={shops} backups={backups} start={{ at, shop }} />;
}
function RestoreForm({ shops, backups, start }) {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const [shopId, setShopId] = useState(start.shop);
  const [at, setAt] = useState(start.at);
  const [everything, setEverything] = useState(false);
  const [typed, setTyped] = useState("");
  const shop = shops.find((s) => s.id === shopId);
  const mine = backups.filter((b) => b.shops.includes(shopId));

  function pickShop(id) {
    setShopId(id);
    setTyped("");
    const its = backups.filter((b) => b.shops.includes(id));
    if (!its.some((b) => b.at === at)) setAt(its[0].at);
  }
  const restore = () =>
    run(async () => {
      const { error } = await change("superadmin_restore", { shop: shopId, copy: at, everything, typed: shop.name });
      if (error) return error;
      const logins = await changeLogin({ action: "restore-logins", shop: shopId, copy: at, everything });
      if (logins.error) return `Restored, but its logins aren't. ${logins.error}`;
      close();
      toast(`${shop.name} is restored`);
    });
  return (
    <Popup title="Restore one shop" yes="Restore" red off={busy || !isTyped(typed, shop.name)} why={problem} onSubmit={restore}>
      <div className="grid2">
        <Field label="Shop">
          <Select value={shopId} onChange={pickShop} options={shops.filter((s) => backups.some((b) => b.shops.includes(s.id))).map((s) => [s.id, s.name])} />
        </Field>
        <Field label="Backup">
          <Select value={at} onChange={setAt} options={mine.map((b) => [b.at, when(b.at)])} />
        </Field>
      </div>
      <Group label="What comes back">
        <Seg
          label="What comes back"
          value={everything}
          onChange={setEverything}
          options={[
            [false, "Only what's missing"],
            [true, "Everything as it was"],
          ]}
        />
      </Group>
      <p>
        {everything
          ? "Its settings, branches and logins go back to how they were then. Reviews and payments made since stay."
          : "Reviews, branches and logins that were deleted since come back. What is there now stays as it is."}
      </p>
      <p className="soft">Other shops aren't touched. A copy of {shop.name} as it is now is saved first.</p>
      <TypeName word={shop.name} value={typed} onChange={setTyped} />
    </Popup>
  );
}
