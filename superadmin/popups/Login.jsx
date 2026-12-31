import { useState } from "react";
import { LOGIN_PAGES, TITLE_MAX } from "../../src/core/loginPages";
import { loginEmail, usernameOf } from "../../src/core/usernames";
import { ask } from "../lib/api";
import { changeLogin } from "../lib/ask";
import { SHOP_CAN } from "../lib/choices";
import { ERRORS } from "../lib/errors";
import { branchName, managersOf, openBranches, ownersOf, usernameProblem, usernamesOf } from "../lib/shops";
import { linkName, passwordProblem } from "../lib/text";
import { Field, Group, Input, Seg, Toggle } from "../ui/Form";
import { confirm, openPopup, Popup, useClose, useWork } from "../ui/Popup";
import Select from "../ui/Select";
import { toast } from "../ui/Toast";
import { openRoles } from "./Roles";
import { say } from "./Message";
import { PasswordBox, Username } from "./parts";

// THE LOGINS OF A SHOP: a new one (an owner, a branch manager, or a custom one: a role named here, with the pages it
// opens), its username or role, a new password, and removing it. A password shows in the message that sends it, and again
// from the list (showPassword).
// (The server function admin-accounts does the work: only it holds Supabase's secret key.)
export const openLogin = (shop, login, branch) => openPopup(<Login shop={shop} login={login} branch={branch} />);
function Login({ shop, login, branch }) {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const had = login && usernameOf(login.email);
  const [typed, setTyped] = useState(had);
  const [password, setPassword] = useState(""); // a new login's
  const [role, setRole] = useState(login?.role || (branch || ownersOf(shop).length ? "branch" : "owner"));
  const [branchId, setBranchId] = useState(() => login?.branch || (branch || shop.branches.find((b) => !managersOf(shop, b.id).length) || shop.branches[0]).id);
  const [title, setTitle] = useState(login?.title || "");
  const [pages, setPages] = useState(login?.pages || []);
  const [place, setPlace] = useState(login?.branch || ""); // a custom one's branch ("" = every branch)
  const custom = role === "custom";
  // until one is typed: "owner", the branch's name, or the role's
  const taken = usernamesOf(shop, login?.id);
  const username = typed ?? (custom && !title.trim() ? "" : linkName(role === "owner" ? "owner" : custom ? title : branchName(shop, branchId), taken));
  const wrong = username && username !== had && usernameProblem(username, taken);
  const badPassword = !login && passwordProblem(password);
  const onlyOwner = login?.role === "owner" && role !== "owner" && ownersOf(shop).length === 1;

  const save = () =>
    run(async () => {
      const who = { shop: shop.id, email: loginEmail(username, shop.slug), role, branch: role === "branch" ? branchId : (custom && place) || null, ...(custom && { title, pages }) };
      const { error } = await changeLogin(login ? { action: "change", id: login.id, ...who } : { action: "create", password, ...who });
      if (error) return error;
      if (!login) return say("login", "Send the login", shop, username, password);
      close();
      toast(username === had ? "Changed. It counts from the next sign-in." : "Changed. They sign in with the new username, and the same password.");
    });

  return (
    <Popup title={login ? "Change this login" : "New login"} yes={login ? "Save" : "Make the login"} off={busy || !username || Boolean(wrong || badPassword) || (custom && !(title.trim() && pages.length))} why={wrong || (password && badPassword) || problem} onSubmit={save}>
      <div className="grid2">
        <Username maxLength={120} value={username} onChange={setTyped} />
        {!login && <PasswordBox value={password} onChange={setPassword} />}
      </div>
      <Group label="Role">
        <Seg
          label="Role"
          value={role}
          onChange={setRole}
          options={[
            ["owner", "Owner"],
            ["branch", "Branch manager"],
            ["custom", "Custom"],
          ]}
        />
      </Group>
      {custom && (
        <>
          <Field label="Role name">
            <Input value={title} onChange={setTitle} maxLength={TITLE_MAX} autoComplete="off" />
          </Field>
          {shop.branches.length > 1 && (
            <Field label="Branch">
              <Select value={place} onChange={setPlace} options={[["", "Every branch"], ...shop.branches.map((b) => [b.id, b.name])]} />
            </Field>
          )}
          {LOGIN_PAGES.map(([group, list]) => (
            <Group key={group} label={group}>
              <div className="page-list">
                {list.map(([key, name]) => (
                  <Toggle key={key} title={name} on={pages.includes(key)} onChange={(on) => setPages(on ? [...pages, key] : pages.filter((page) => page !== key))} />
                ))}
              </div>
            </Group>
          ))}
        </>
      )}
      {role === "branch" && (
        <Field label="Branch">
          <Select value={branchId} onChange={setBranchId} options={shop.branches.map((b) => [b.id, b.name])} />
        </Field>
      )}
      {onlyOwner && <p className="note red">This is the only owner login. Nobody at the shop would see every branch or its settings any more.</p>}
    </Popup>
  );
}

export const openLoginPassword = (shop, login) => openPopup(<LoginPassword shop={shop} login={login} />);
function LoginPassword({ shop, login }) {
  const { busy, problem, run } = useWork();
  const [password, setPassword] = useState("");
  const username = usernameOf(login.email);
  const bad = passwordProblem(password);
  const save = () =>
    run(async () => {
      const { error } = await changeLogin({ action: "password", shop: shop.id, id: login.id, password });
      if (error) return error;
      say("login", "New password", shop, username, password);
    });
  return (
    <Popup title="New password" yes="Save" off={busy || Boolean(bad)} why={(password && bad) || problem} onSubmit={save}>
      <PasswordBox label={`Password of ${username}`} value={password} onChange={setPassword} />
      <p className="soft">The one they have now stops working at once.</p>
    </Popup>
  );
}

// the login with its password, in the message that sends it again. Answers what went wrong
export async function showPassword(shop, login) {
  const { data, error } = await ask("admin-accounts", { action: "show-password", shop: shop.id, id: login.id });
  if (error) return error === "Unknown action." ? ERRORS.oldFunction : error;
  say("login", "Username and password", shop, usernameOf(login.email), data.password);
}

export function askRemoveLogin(shop, login) {
  const only = login.role === "owner" && ownersOf(shop).length === 1;
  confirm({
    title: only ? "Remove the only owner login?" : "Remove this login?",
    text: only ? (
      `After this, nobody at ${shop.name} can open every branch or its settings. If the owner changed, add the new owner's login first.`
    ) : (
      <>
        <b>{usernameOf(login.email)}</b> can't sign in any more.
      </>
    ),
    yes: only ? "Remove it anyway" : "Remove login",
    red: true,
    work: async () => (await changeLogin({ action: "delete", shop: shop.id, id: login.id })).error,
    done: "Login removed",
  });
}

// (an owner of one branch reads all its AI reports)
export const openShopRoles = (shop) =>
  openRoles(["Owner", "Branch manager", "Custom"], openBranches(shop) > 1 ? SHOP_CAN : SHOP_CAN.map(([what, owner, ...others]) => [what, what === "AI reports" ? "All of them" : owner, ...others]));
