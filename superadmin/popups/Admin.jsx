import { useState } from "react";
import { changeLogin } from "../lib/ask";
import { ADMIN_CAN, LEVELS } from "../lib/choices";
import { adminMessage } from "../lib/messages";
import { ME } from "../lib/me";
import { askMe } from "../lib/session";
import { isEmail, newPassword } from "../lib/text";
import { Field, Group, Input, Seg } from "../ui/Form";
import { confirm, openPopup, Popup, useClose, useWork } from "../ui/Popup";
import { toast } from "../ui/Toast";
import { sayTo } from "./Message";
import { useTaken } from "./parts";
import { openRoles } from "./Roles";

// THE ADMINS OF THIS SITE: a new one, their name, email or role, a new password, and removing them
export const openAdmin = (admin) => openPopup(<Admin admin={admin} />);
function Admin({ admin }) {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const [name, setName] = useState(admin?.name || "");
  const [email, setEmail] = useState(admin?.email || "");
  const [level, setLevel] = useState(admin?.level || "view");
  const taken = useTaken(email, admin?.id);
  const me = admin && admin.id === ME.get().id;

  const save = () =>
    run(async () => {
      const password = newPassword();
      const who = { name: name.trim(), email: email.trim().toLowerCase(), level };
      const { error } = await changeLogin(admin ? { action: "admin-change", id: admin.id, ...who } : { action: "admin-add", password, ...who });
      if (error) return error;
      if (!admin) return sayTo(who.name, "Send the login", adminMessage(who.email, password));
      if (me) await askMe();
      close();
      toast("Saved");
    });

  return (
    <Popup title={admin ? `Change ${admin.name}` : "Add an admin"} yes={admin ? "Save" : "Make the login"} off={busy || !name.trim() || !isEmail(email) || Boolean(taken)} why={taken || problem} onSubmit={save}>
      <div className="grid2">
        <Field label="Name">
          <Input autoComplete="off" maxLength={60} value={name} onChange={setName} />
        </Field>
        <Field label="Email">
          <Input type="email" autoComplete="off" maxLength={120} value={email} onChange={setEmail} />
        </Field>
      </div>
      {!me && (
        <Group label="Role" note={<small>{LEVELS[level][1]}</small>}>
          <Seg label="Role" value={level} onChange={setLevel} options={Object.entries(LEVELS).map(([id, [title]]) => [id, title])} />
        </Group>
      )}
    </Popup>
  );
}

export const askAdminPassword = (admin) =>
  confirm({
    title: "Make a new password?",
    text: `The password ${admin.name} has now stops working at once.`,
    yes: "Make it",
    work: async () => {
      const password = newPassword();
      const { error } = await changeLogin({ action: "admin-password", id: admin.id, password });
      if (error) return error;
      sayTo(admin.name, "New password", adminMessage(admin.email, password));
    },
  });

export const askRemoveAdmin = (admin) =>
  confirm({
    title: `Remove ${admin.name}?`,
    text: "They are signed out and can't open this site any more.",
    yes: "Remove",
    red: true,
    work: async () => (await changeLogin({ action: "admin-remove", id: admin.id })).error,
    done: "Removed",
  });

export const openAdminRoles = () => openRoles(Object.values(LEVELS).map(([name]) => name), ADMIN_CAN);
