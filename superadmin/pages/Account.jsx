import { useState } from "react";
import { checkPassword, setPassword } from "../../src/core/auth";
import { change } from "../lib/ask";
import { LEVELS } from "../lib/choices";
import { dayOf, show, when } from "../lib/days";
import { ERRORS } from "../lib/errors";
import { can, useMe } from "../lib/me";
import { askMe } from "../lib/session";
import { num } from "../lib/text";
import { openAdmin } from "../popups/Admin";
import BackupCodes from "../popups/BackupCodes";
import { openNewPhone } from "../popups/NewPhone";
import { Field, Input } from "../ui/Form";
import { Figure } from "../ui/Figures";
import { Button, Card, Face, Facts, Head, LinkButton, Mark, Meter, Who } from "../ui/Parts";
import { confirm, openPopup, useWork } from "../ui/Popup";
import { toast } from "../ui/Toast";

// YOUR ACCOUNT, opened from the name at the bottom of the menu. A password typed here is never kept
export const MIN_PASSWORD = 12; // the same as in supabase/functions/admin-accounts
const CODES = 10;

const askNewCodes = () =>
  confirm({
    title: `Make ${CODES} new backup codes?`,
    text: "The ones you have now stop working.",
    yes: "Make them",
    work: async () => {
      const { data, error } = await change("superadmin_new_codes");
      if (error) return error;
      await askMe();
      openPopup(<BackupCodes list={data} />);
    },
  });

export default function Account() {
  const me = useMe();
  return (
    <>
      <Head title="Your account" />
      <div className="halves">
        <div className="col">
          <Card title="You">
            <Who pic={<Face name={me.name} />} first={me.name} second={me.email} />
            <Facts
              rows={[
                ["Role", LEVELS[me.level][0]],
                ["Signed in", when(me.signed_in_at)],
              ]}
            />
            <p className="acts">
              <Button kind="line" icon="edit" need="full" onClick={() => openAdmin(me)}>
                Change name or email
              </Button>
              {can("see") && (
                <LinkButton kind="line" href="#/admins/sessions">
                  Your devices
                </LinkButton>
              )}
            </p>
          </Card>
          <Password me={me} />
        </div>
        <div className="col">
          <Card title="6-digit codes">
            <Facts rows={[["Codes app", <Mark state="active">On</Mark>], me.phone_at && ["This phone since", show(dayOf(me.phone_at))]]} />
            <p>
              <Button kind="line" icon="phone" onClick={openNewPhone}>
                Move to a new phone
              </Button>
            </p>
          </Card>
          <Card title="Backup codes">
            <p className="big">
              <Figure value={num(me.codes)} />
              of {CODES} left
            </p>
            <Meter part={me.codes / CODES} />
            <p>One of them signs you in when your phone is lost.</p>
            <p>
              <Button kind="line" icon="undo" onClick={askNewCodes}>
                Make {CODES} new codes
              </Button>
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}

const EMPTY = { now: "", next: "", again: "" };
function Password({ me }) {
  const { busy, problem, run } = useWork();
  const [form, setForm] = useState(EMPTY);
  const { now, next, again } = form;
  const box = (part, name, complete) => (
    <Field label={name}>
      <Input type="password" autoComplete={complete} maxLength={72} value={form[part]} onChange={(v) => setForm({ ...form, [part]: v })} />
    </Field>
  );
  const save = (event) => {
    event.preventDefault();
    run(async () => {
      if (!now) return "Type the password you have now";
      if (next.length < MIN_PASSWORD) return `The new password needs ${MIN_PASSWORD} characters or more`;
      if (next !== again) return "The two new passwords aren't the same";
      if (next === now) return ERRORS.samePassword;
      const { error: wrong } = await checkPassword(me.email, now);
      if (wrong) return wrong.status === 429 ? ERRORS.busy : wrong.status && wrong.status < 500 ? ERRORS.wrongPassword : ERRORS.offline;
      const { error } = await setPassword(next);
      if (error) return error.code === "weak_password" ? ERRORS.leaked : error.code === "same_password" ? ERRORS.samePassword : error.status ? ERRORS.unknown : ERRORS.offline;
      await change("superadmin_changed", { thing: "password" });
      await askMe();
      setForm(EMPTY);
      toast("Password changed");
    });
  };
  return (
    <Card title="Password">
      <form noValidate onSubmit={save}>
        {me.password_at && <p className="soft">Changed {show(dayOf(me.password_at))}</p>}
        <input type="text" name="email" autoComplete="username" value={me.email} readOnly hidden />
        {box("now", "Password now", "current-password")}
        <div className="grid2">
          {box("next", `New password, ${MIN_PASSWORD} characters or more`, "new-password")}
          {box("again", "New password again", "new-password")}
        </div>
        {problem && (
          <p className="bad" role="alert">
            {problem}
          </p>
        )}
        <p>
          <Button type="submit" disabled={busy}>
            Change password
          </Button>
        </p>
      </form>
    </Card>
  );
}
