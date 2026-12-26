import { createContext, useContext, useEffect, useRef, useState } from "react";
import { onRoute } from "../lib/route";
import { store } from "../lib/store";
import { Field, Input } from "./Form";
import { Button, IconButton } from "./Parts";
import { toast } from "./Toast";

// THE POP-UPS: one window for all of them. openPopup(<PayPopup shop={shop} />) opens one; the one that is open is
// replaced. Escape, the cross and a click beside it close it.
const OPEN = store(null); // { id, content }
let count = 0;
export const openPopup = (content) => OPEN.set({ id: ++count, content });
export const closePopup = () => OPEN.get() && OPEN.set(null);
const Close = createContext(() => {});
// closes the pop-up this is called in (not one that was opened after it)
export const useClose = () => useContext(Close);

export default function PopupHost() {
  const open = OPEN.use();
  const box = useRef(null);
  const id = open?.id;
  const close = () => OPEN.get()?.id === id && OPEN.set(null);

  useEffect(() => {
    const el = box.current;
    if (!id) return void (el.open && el.close());
    if (!el.open) el.showModal();
    focusFirst(el);
  }, [id]);
  // the page before is gone: so is its pop-up
  useEffect(() => onRoute(closePopup), []);

  return (
    <dialog
      id="modal"
      ref={box}
      aria-labelledby="modal-h"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onMouseDown={(event) => event.target === box.current && close()}
    >
      {open && (
        <Close.Provider key={id} value={close}>
          {open.content}
        </Close.Provider>
      )}
    </dialog>
  );
}
// the first box to fill in, or the first choice, or the last button
const FIRST = [".m-body :is(input:not([readonly], [type=checkbox]), textarea)", ".m-body :is(.sel, .seg button)", "footer .btn:last-child"];
const focusFirst = (el) => FIRST.map((what) => el.querySelector(what)).find(Boolean)?.focus();

// How every pop-up looks: a title with a cross, what is in it, and its buttons.
//   yes, off, red   the button that does it: its name, when it can't be pressed, and if it takes something away. Enter presses it
//   no              the button beside it that only closes ("" = none)
//   why             what is still missing, or what went wrong
//   buttons         more buttons, between those two
export function Popup({ title, yes, off, red, no = "Cancel", why, buttons, onSubmit, children }) {
  const close = useClose();
  const form = useRef(null);
  useEffect(() => focusFirst(form.current), []); // one that comes in place of another (the next step, or what was loading)
  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!off) onSubmit?.();
      }}
    >
      <header>
        <h2 id="modal-h">{title}</h2>
        <IconButton icon="close" label="Close" onClick={close} />
      </header>
      <div className="m-body">{children}</div>
      <footer>
        {why && (
          <span className="why bad" role="alert">
            {why}
          </span>
        )}
        {no && (
          <Button kind="line" onClick={close}>
            {no}
          </Button>
        )}
        {buttons}
        {yes && (
          <Button type="submit" kind={red ? "red" : ""} disabled={off}>
            {yes}
          </Button>
        )}
      </footer>
    </form>
  );
}

// A button's work: run(async () => "what went wrong" or nothing). While it runs `busy` is true, so nothing is done twice.
export function useWork() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function run(work) {
    if (busy) return;
    setBusy(true);
    setProblem("");
    const wrong = await work();
    setBusy(false);
    setProblem(wrong || "");
  }
  return { busy, problem, run };
}

// "Are you sure": confirm({ title, text, yes, red, word (a name to type first), work, done (a short note) }).
// work() answers what went wrong, or nothing
export const confirm = (options) => openPopup(<Confirm {...options} />);
export const isTyped = (typed, word) => typed.trim().toLowerCase() === word.trim().toLowerCase();
function Confirm({ title, text, yes, no, red = false, word, work, done }) {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const [typed, setTyped] = useState("");
  const go = () =>
    run(async () => {
      const wrong = await work?.();
      if (wrong) return wrong;
      close();
      if (done) toast(done);
    });
  return (
    <Popup title={title} yes={yes} no={no} red={red} why={problem} off={busy || (word && !isTyped(typed, word))} onSubmit={go}>
      <p>{text}</p>
      {word && <TypeName word={word} value={typed} onChange={setTyped} />}
    </Popup>
  );
}

export const TypeName = ({ word, value, onChange }) => (
  <Field
    label={
      <>
        Type <b>{word}</b> to go on
      </>
    }
  >
    <Input autoComplete="off" value={value} onChange={onChange} />
  </Field>
);
