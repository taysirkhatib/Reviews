import { change } from "../lib/ask";
import { COUNTRY_CHOICES, DELETE_DAYS, TYPE_CHOICES, zoneChoices, zoneOf } from "../lib/choices";
import { useShop } from "../lib/data";
import { inDays, show } from "../lib/days";
import { can } from "../lib/me";
import { setPick } from "../lib/picks";
import { go, guard } from "../lib/route";
import { hostOf } from "../lib/shops";
import { Field, Input, TextArea } from "../ui/Form";
import { Button, Card, Pair, Waiting } from "../ui/Parts";
import { confirm } from "../ui/Popup";
import Select from "../ui/Select";
import { changedBy, SaveBar, useDraft } from "./draft";
import { PartHead, TurnOn } from "./parts";

// SETTINGS > DETAILS: the shop's name, its owner and where it is; suspending and deleting it
export default function Details({ shop }) {
  const { data, error } = useShop(shop);
  return (
    <>
      <PartHead shop={shop} section="details">
        {changedBy(data?.changed.details)}
      </PartHead>
      <div className="main-side">
        <Card title="Details">{data ? <Form shop={shop} data={data} /> : <Waiting error={error} count={9} />}</Card>
        {can("full") && (
          <Card className="flush" title="Suspend or delete">
            <ul className="lines">
              <li>
                <div>{shop.status === "suspended" ? <Pair first="Suspended" second="Its rating page and logins are off. Its data is kept." /> : <Pair first="Suspend" second="Stops its rating page and logins. Its data is kept." />}</div>
                {shop.status === "suspended" ? (
                  <TurnOn shop={shop} kind="line small" />
                ) : (
                  <Button kind="line small danger" onClick={() => askSuspend(shop)}>
                    Suspend
                  </Button>
                )}
              </li>
              <li>
                <div>
                  <Pair first="Delete" second={`Closes it at once. You can restore it for ${DELETE_DAYS} days.`} />
                </div>
                <Button kind="line small danger" onClick={() => askDelete(shop)}>
                  Delete
                </Button>
              </li>
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}

function Form({ shop, data }) {
  const draft = useDraft({
    shop,
    part: "details",
    saved: data.details,
    at: data.now,
    send: ({ phone, ...v }) => ({ ...v, name: v.name.trim(), owner: v.owner.trim(), notes: v.notes.trim(), ...(phone !== null && { phone: phone.trim() }) }),
    problem: (v) => (!v.name.trim() ? "The shop has no name" : !v.owner.trim() ? "The owner has no name" : ""),
  });
  const { v, set } = draft;
  return (
    <>
      <fieldset className="col" disabled={draft.locked}>
        <div className="grid2">
          <Field label="Shop name">
            <Input maxLength={80} value={v.name} onChange={(name) => set({ name })} />
          </Field>
          <Field label="Address">
            <input value={hostOf(shop)} readOnly />
          </Field>
          <Field label="Owner's name">
            <Input maxLength={60} value={v.owner} onChange={(owner) => set({ owner })} />
          </Field>
          {can("full") && (
            <Field label="Owner's WhatsApp">
              <span className="pre">
                <i>+{v.country}</i>
                <Input inputMode="tel" maxLength={16} value={v.phone} onChange={(phone) => set({ phone })} />
              </span>
            </Field>
          )}
          <Field label="Business type">
            <Select value={v.type} onChange={(type) => set({ type })} options={TYPE_CHOICES} />
          </Field>
          <Field label="Country">
            <Select value={v.country} onChange={(country) => set({ country, zone: zoneOf(country) })} options={COUNTRY_CHOICES} />
          </Field>
          <Field label="Time zone">
            <Select value={v.zone} onChange={(zone) => set({ zone })} options={zoneChoices(v.zone)} />
          </Field>
        </div>
        <Field label="Notes, only for you">
          <TextArea rows="3" maxLength={2000} value={v.notes} onChange={(notes) => set({ notes })} />
        </Field>
      </fieldset>
      <SaveBar draft={draft} />
    </>
  );
}

const askSuspend = (shop) =>
  confirm({
    title: `Suspend ${shop.name}?`,
    text: "Its rating page stops taking reviews and its logins can't sign in. Its data is kept.",
    yes: "Suspend",
    red: true,
    work: async () => (await change("superadmin_set_status", { shop: shop.id, to_status: "suspended" })).error,
    done: "Suspended",
  });
const askDelete = (shop) =>
  confirm({
    title: `Delete ${shop.name}?`,
    text: `It closes at once. Everything is erased on ${show(inDays(DELETE_DAYS))}; until then you can restore it.`,
    word: shop.name,
    yes: "Delete shop",
    red: true,
    work: async () => {
      const { error } = await change("superadmin_delete_shop", { shop: shop.id, typed: shop.name });
      if (error) return error;
      setPick("shops/filter", "deleted");
      guard.ask = null; // nothing here is saved any more
      go("#/shops");
    },
    done: `Deleted. You can restore it for ${DELETE_DAYS} days.`,
  });
