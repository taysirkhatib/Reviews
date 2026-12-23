import { useState } from "react";
import { updateShop } from "../lib/shops";
import { BUSINESS_TYPES } from "../lib/types";

// [phone code, country, its usual time zone]
const COUNTRIES = [
  ["961", "Lebanon", "Asia/Beirut"],
  ["971", "UAE", "Asia/Dubai"],
  ["966", "Saudi Arabia", "Asia/Riyadh"],
  ["974", "Qatar", "Asia/Qatar"],
  ["965", "Kuwait", "Asia/Kuwait"],
  ["973", "Bahrain", "Asia/Bahrain"],
  ["968", "Oman", "Asia/Muscat"],
  ["962", "Jordan", "Asia/Amman"],
  ["964", "Iraq", "Asia/Baghdad"],
  ["20", "Egypt", "Africa/Cairo"],
  ["90", "Türkiye", "Europe/Istanbul"],
  ["357", "Cyprus", "Asia/Nicosia"],
  ["33", "France", "Europe/Paris"],
  ["44", "United Kingdom", "Europe/London"],
  ["1", "United States / Canada", "America/New_York"],
];
const ZONES = Intl.supportedValuesOf?.("timeZone") || [];

// The country (phone code for WhatsApp links) and the time zone (reports and alerts): picking a country moves the
// time zone to its usual one. value: { country_code, time_zone }.
export function PlaceFields({ value, onChange }) {
  const known = COUNTRIES.some(([code]) => code === value.country_code);
  return (
    <>
      <label className="field">
        Country
        <select
          value={value.country_code}
          onChange={(e) => {
            const country = COUNTRIES.find(([code]) => code === e.target.value);
            onChange({ country_code: e.target.value, time_zone: country?.[2] || value.time_zone });
          }}
        >
          {!known && <option value={value.country_code}>+{value.country_code}</option>}
          {COUNTRIES.map(([code, name]) => (
            <option key={code} value={code}>
              {name} (+{code})
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Time zone
        <select value={value.time_zone} onChange={(e) => onChange({ time_zone: e.target.value })}>
          {!ZONES.includes(value.time_zone) && <option value={value.time_zone}>{value.time_zone}</option>}
          {ZONES.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

// A SHOP'S DETAILS: name, business type, country, time zone and your notes about it.
export default function Details({ shop, onChange }) {
  const start = {
    name: shop.name,
    business_type: shop.business_type,
    country_code: shop.country_code,
    time_zone: shop.time_zone,
    notes: shop.notes || "",
  };
  const [draft, setDraft] = useState(start);
  const [status, setStatus] = useState(null); // { text, error }
  const [busy, setBusy] = useState(false);
  const changed = JSON.stringify(draft) !== JSON.stringify(start);

  async function save(event) {
    event.preventDefault();
    if (busy || !draft.name.trim()) return;
    setBusy(true);
    const { error } = await updateShop(shop.id, { ...draft, name: draft.name.trim(), notes: draft.notes.trim() || null });
    setBusy(false);
    setStatus(error ? { text: error.message, error: true } : { text: "Saved." });
    if (!error) onChange?.();
  }

  return (
    <section className="card" aria-labelledby="dt-h">
      <h2 id="dt-h">Details</h2>
      <form className="inline-form" onSubmit={save}>
        <label className="field">
          Shop name
          <input maxLength={80} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </label>
        <label className="field">
          Business type
          <select value={draft.business_type} onChange={(e) => setDraft({ ...draft, business_type: e.target.value })}>
            {BUSINESS_TYPES.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </label>
        <PlaceFields value={draft} onChange={(changes) => setDraft({ ...draft, ...changes })} />
        <label className="field full">
          Notes (only you see them)
          <textarea rows={3} maxLength={2000} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
        </label>
        <div className="row">
          <button className="btn small" disabled={busy || !changed || !draft.name.trim()}>
            Save details
          </button>
          <span className={status?.error ? "msg error" : "muted"} role="status">
            {status?.error || !changed ? status?.text : ""}
          </span>
        </div>
      </form>
    </section>
  );
}
