import { useEffect, useMemo, useState } from "react";
import { change } from "../lib/ask";
import { useShop } from "../lib/data";
import { dayName, dayOf, clock } from "../lib/days";
import { can } from "../lib/me";
import { guard } from "../lib/route";
import { readSettings } from "../lib/start";
import { same } from "../lib/text";
import { openConflict } from "../popups/Conflict";
import { Button, Card, Lines, Problem } from "../ui/Parts";
import { confirm, useWork } from "../ui/Popup";
import { toast } from "../ui/Toast";

// AN EDITING PAGE OF A SHOP. What is typed is a draft until it is saved: leaving with one asks first, and when somebody else
// saved the page meanwhile it asks whose stays.

// Everything the pages need of this shop: { data (superadmin_shop), settings (as its own pages read them), waiting }. `waiting`
// is what to show until it is there
export function useSettings(shop) {
  const { data, error } = useShop(shop);
  const settings = useMemo(() => data && readSettings(shop.slug, data.settings), [data, shop.slug]);
  const waiting = !data && (error ? <Problem>{error}</Problem> : <Card><Lines count={9} /></Card>);
  return { data, settings, waiting };
}

//   part      its name in superadmin_save(); need: who may change it (lib/me.js)
//   saved     what the database has, in the form this page edits; at: when that was read
//   problem   (v) why it can't be saved yet, or ""
//   send      (v) what superadmin_save() gets
//   ready     async (v) { data: v made ready to be saved (a logo goes to Storage), error }
//   ask       (v, save) asks something before it is saved, and calls save() itself; answers false when there is nothing to ask
export function useDraft({ shop, part, need = "full", saved, at, send, problem = () => "", ready, ask = () => false }) {
  const [base, setBase] = useState(saved);
  const [seen, setSeen] = useState(at);
  const [v, setV] = useState(saved);
  const { busy, problem: failed, run } = useWork();
  const dirty = !same(v, base);

  // what somebody else saved shows here too, while nothing is being edited
  if (!dirty && !busy && at > seen) {
    setBase(saved);
    setSeen(at);
    setV(saved);
  }

  useEffect(() => {
    if (!dirty) return undefined;
    const leaving = (leave) => confirm({ title: "Leave without saving?", text: "Your changes on this page aren't saved.", yes: "Leave", no: "Stay", red: true, work: leave });
    guard.ask = leaving;
    return () => {
      if (guard.ask === leaving) guard.ask = null;
    };
  }, [dirty]);

  // `since`: null = save whatever somebody else did
  const store = (since) =>
    run(async () => {
      const made = ready ? await ready(v) : { data: v };
      if (made.error) return made.error;
      const { data, error } = await change("superadmin_save", { shop: shop.id, part, changes: send(made.data), seen: since });
      if (error) return error;
      if (data.conflict) {
        openConflict(
          data.conflict,
          () => store(null),
          () => {
            setV(base);
            toast("Kept. Your changes were left out.");
          }
        );
        return "";
      }
      setBase(made.data);
      setV(made.data);
      setSeen(data.at);
      toast("Saved");
    });
  const save = () => ask(v, () => store(seen)) || store(seen);

  const set = (more) => setV((old) => ({ ...old, ...(typeof more === "function" ? more(old) : more) }));
  return { v, set, dirty, busy, save, discard: () => setV(base), bad: problem(v), failed, locked: busy || !can(need) };
}

export function SaveBar({ draft: { dirty, busy, bad, failed, save, discard } }) {
  if (!dirty) return null;
  return (
    <div className="save">
      <span className={bad || failed ? "bad" : ""} role={failed ? "alert" : undefined}>
        {bad || failed || "Not saved yet"}
      </span>
      <Button kind="line small" disabled={busy} onClick={discard}>
        Discard
      </Button>
      <Button kind="small" disabled={busy || Boolean(bad)} onClick={save}>
        Save changes
      </Button>
    </div>
  );
}

// the choices on one side, the live preview beside them, the save bar under
export const Editor = ({ draft, preview, acts, children }) => (
  <>
    <div className="editor">
      <fieldset className="col" disabled={draft.locked}>
        {children}
      </fieldset>
      <aside className="preview">
        <Card className="preview-card" title="Preview" acts={acts}>
          {preview}
        </Card>
      </aside>
    </div>
    <div className="save-bar">
      <SaveBar draft={draft} />
    </div>
  </>
);

// who changed a page last, or nothing
export function changedBy(last) {
  if (!last) return null;
  const day = dayName(dayOf(last.at)).replace(/^[TY]/, (c) => c.toLowerCase());
  return (
    <small>
      Changed {day} {clock(last.at)} by {last.me ? "you" : last.who}
    </small>
  );
}
