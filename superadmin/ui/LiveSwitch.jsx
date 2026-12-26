import { useEffect, useState } from "react";
import { BareSwitch, Toggle } from "./Form";
import { toast } from "./Toast";

// A SWITCH THAT SAVES AT ONCE: it moves right away, and goes back when that didn't work. save(on) answers what went wrong, or
// nothing; `on` is what the database says. With a title it is a switch with words beside it (ui/Form.jsx)
export default function LiveSwitch({ on, save, disabled, ...rest }) {
  const [wanted, setWanted] = useState(null);
  useEffect(() => setWanted(null), [on]);
  async function flip(next) {
    setWanted(next);
    const wrong = await save(next);
    if (!wrong) return;
    setWanted(null);
    toast(wrong);
  }
  const Shown = rest.title ? Toggle : BareSwitch;
  return <Shown {...rest} on={wanted ?? on} disabled={disabled || wanted !== null} onChange={flip} />;
}
