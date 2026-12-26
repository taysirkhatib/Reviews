import { useEffect, useState } from "react";
import { checkCode, codeFactor, removeFactor, setUpCode } from "../../src/core/auth";
import { call } from "../lib/api";
import { change } from "../lib/ask";
import { ERRORS } from "../lib/errors";
import { ME } from "../lib/me";
import { askMe } from "../lib/session";
import { Field, Input } from "../ui/Form";
import { Waiting } from "../ui/Parts";
import { openPopup, Popup, useClose, useWork } from "../ui/Popup";
import { toast } from "../ui/Toast";
import { Scan } from "../signin/SignIn";

// THE 6-DIGIT CODES ON A NEW PHONE: the new one is connected first, then the old one stops working
export const openNewPhone = () => openPopup(<NewPhone />);
function NewPhone() {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const [factor, setFactor] = useState(null); // { old (its id), id, qr, secret }
  const [digits, setDigits] = useState("");
  useEffect(() => {
    let here = true;
    (async () => {
      // signed in with a backup code: the lost phone is forgotten first, or Supabase asks for its codes
      if (ME.get().by_code) await call("superadmin_forget_phone");
      const { factorId: old } = await codeFactor();
      const made = await setUpCode();
      if (here) setFactor(made.error ? { error: ERRORS.unknown } : { old, id: made.factorId, qr: made.qr, secret: made.secret });
    })();
    return () => {
      here = false;
    };
  }, []);

  const save = () =>
    run(async () => {
      const { error } = await checkCode(factor.id, digits);
      if (error) return error.status && error.status < 500 ? ERRORS.wrongCode : ERRORS.offline;
      if (factor.old) {
        const { error: kept } = await removeFactor(factor.old);
        if (kept) return ERRORS.unknown;
      }
      await change("superadmin_changed", { thing: "phone" });
      await askMe();
      close();
      toast("The new phone gives the codes now");
    });
  return (
    <Popup title="Move the codes to a new phone" yes="Move them" off={busy || !factor?.id || digits.length !== 6} why={problem} onSubmit={save}>
      {factor?.qr ? (
        <>
          <Scan {...factor} />
          <Field label="The 6 digits it shows">
            <Input className="digits" autoFocus inputMode="numeric" autoComplete="off" maxLength={6} value={digits} onChange={(text) => setDigits(text.replace(/\D/g, ""))} />
          </Field>
        </>
      ) : (
        <Waiting error={factor?.error} count={5} again={null} />
      )}
    </Popup>
  );
}
