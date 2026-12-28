import { useState } from "react";
import { loginEmail } from "../../src/core/usernames";
import { change, changeLogin } from "../lib/ask";
import { useAlerts } from "../lib/data";
import { isOk, sendTest } from "../lib/telegram";
import { MESSAGES } from "../lib/messages";
import { go, shopHref } from "../lib/route";
import { branchCount, hostOf, openBranches, perWhat, usernameProblem, usernamesOf } from "../lib/shops";
import { linkName, linkProblem, passwordProblem, plural, usd } from "../lib/text";
import { Field, Input, Toggle } from "../ui/Form";
import { Button, Waiting } from "../ui/Parts";
import { confirm, openPopup, Popup, useClose, useWork } from "../ui/Popup";
import { toast } from "../ui/Toast";
import { BranchCodes, PasswordBox, Username } from "./parts";
import { say } from "./Message";

// A SHOP'S BRANCHES: a new one, another name, who gets its Telegram alerts, closing and deleting it
const NAME_MAX = 60;
const nameTaken = (shop, name, but) => (shop.branches.some((b) => b.id !== but && b.name.trim().toLowerCase() === name.trim().toLowerCase()) ? "Another branch has this name" : "");

// ── a new branch in three steps: the branch, its manager's login, and what to print and send ──
export const openNewBranch = (shop) => openPopup(<NewBranch shop={shop} />);
function NewBranch({ shop }) {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => ({ name: "", code: "", typed: false, make: true, username: null, password: "" }));
  const [branch, setBranch] = useState(null); // once it is there
  const { name, code, typed, make, password } = form;
  const set = (more) => setForm((old) => ({ ...old, ...more }));
  const taken = usernamesOf(shop);
  const username = form.username ?? linkName(name, taken); // its branch's name, until one is typed
  const badLogin = make && username && usernameProblem(username, taken);
  const badPassword = make && passwordProblem(password);
  const codes = shop.branches.map((b) => b.code);
  const badBranch = name.trim() ? nameTaken(shop, name) || linkProblem(code, codes) : "";

  const add = () =>
    run(async () => {
      let made = branch;
      if (!made) {
        const { data, error } = await change("superadmin_add_branch", { shop: shop.id, branch_name: name.trim(), branch_code: code });
        if (error) return error;
        setBranch((made = data));
      }
      if (make) {
        const { error } = await changeLogin({ action: "create", shop: shop.id, email: loginEmail(username, shop.slug), password, role: "branch", branch: made.id });
        if (error) return `${made.name} is added, but its login isn't. ${error}`;
      }
      setStep(2);
    });
  const dots = (
    <ol className="dots" aria-label={`Step ${step + 1} of 3`}>
      {["Branch", "Login", "Ready"].map((text, i) => (
        <li key={text} className={i === step ? "on" : i < step ? "done" : ""}>
          {text}
        </li>
      ))}
    </ol>
  );

  if (step === 2) {
    return (
      <Popup
        title={`${branch.name} is open`}
        no=""
        buttons={
          <>
            {make && (
              <Button kind="line" icon="whatsapp" onClick={() => say("login", "Send the login", shop, username, password)}>
                Send the login
              </Button>
            )}
            <Button onClick={close}>Done</Button>
          </>
        }
      >
        {dots}
        <BranchCodes shop={shop} branch={branch} />
        {make && <pre>{MESSAGES.login(shop, "en", username, password)}</pre>}
      </Popup>
    );
  }
  if (step === 1) {
    return (
      <Popup
        key="login"
        title="Add a branch"
        no=""
        yes={branch ? "Try again" : "Add the branch"}
        off={busy || (make && !username) || Boolean(badLogin || badPassword)}
        why={badLogin || (password && badPassword) || problem}
        onSubmit={add}
        buttons={
          !branch && (
            <Button kind="line" onClick={() => setStep(0)}>
              Back
            </Button>
          )
        }
      >
        {dots}
        <Toggle on={make} onChange={(on) => set({ make: on })} title="Make a login for its manager" />
        {make && (
          <div className="grid2">
            <Username value={username} onChange={(v) => set({ username: v })} />
            <PasswordBox value={password} onChange={(v) => set({ password: v })} />
          </div>
        )}
      </Popup>
    );
  }
  return (
    <Popup title="Add a branch" yes="Next" off={!name.trim() || Boolean(badBranch)} why={badBranch} onSubmit={() => setStep(1)}>
      {dots}
      <div className="grid2">
        <Field label="Name">
          <Input autoComplete="off" maxLength={NAME_MAX} value={name} onChange={(v) => set({ name: v, ...(!typed && { code: v.trim() ? linkName(v, codes) : "" }) })} />
        </Field>
        <Field label="Link name">
          <Input autoComplete="off" spellCheck="false" maxLength={40} value={code} onChange={(v) => set({ code: v.toLowerCase(), typed: v !== "" })} />
        </Field>
      </div>
      <p className="soft">
        {hostOf(shop)}/?branch={code || "…"}
        <br />
        {usd(shop.price)} more a {perWhat(shop)}, from the next payment.
      </p>
    </Popup>
  );
}

// ── another name ──
export const openRenameBranch = (shop, branch) => openPopup(<RenameBranch shop={shop} branch={branch} />);
function RenameBranch({ shop, branch }) {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const [name, setName] = useState(branch.name);
  const bad = nameTaken(shop, name, branch.id);
  const save = () =>
    run(async () => {
      const { error } = await change("superadmin_change_branch", { branch: branch.id, branch_name: name.trim(), is_open: branch.open });
      if (error) return error;
      close();
      toast("Renamed");
    });
  return (
    <Popup title="Rename the branch" yes="Save" off={busy || !name.trim() || Boolean(bad)} why={bad || problem} onSubmit={save}>
      <Field label="Name">
        <Input maxLength={NAME_MAX} value={name} onChange={setName} />
      </Field>
      <p className="soft">Its link and printed QR codes stay the same.</p>
    </Popup>
  );
}

// ── who gets its low ratings in Telegram: a person, a group, or both. The shop's own group gets those of every branch ──
export const openTelegram = (shop, branch) => openPopup(<Telegram shop={shop} branch={branch} />);
function Telegram({ shop, branch }) {
  const { data, error } = useAlerts(shop);
  if (!data) {
    return (
      <Popup title={`Telegram: ${branch.name}`} no="Close">
        <Waiting error={error} />
      </Popup>
    );
  }
  return <TelegramForm shop={shop} branch={branch} bot={data.bot} saved={data.branches[branch.id] || {}} />;
}
function TelegramForm({ shop, branch, bot, saved }) {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const [user, setUser] = useState(saved.user || "");
  const [chat, setChat] = useState(saved.chat || "");
  const [answers, setAnswers] = useState([]); // of the test: [{ chat, state, why }]
  const changed = user.trim() !== (saved.user || "") || chat.trim() !== (saved.chat || "");
  const bad = !isOk.user(user) ? "A user ID has only digits, like 987654321" : !isOk.chat(chat) ? "A chat ID is a number, like -1001234567890" : "";
  const keep = async () => (changed ? (await change("superadmin_branch_telegram", { branch: branch.id, telegram_user: user.trim(), telegram_chat: chat.trim() })).error : "");

  const save = () =>
    run(async () => {
      const wrong = await keep();
      if (wrong) return wrong;
      close();
      toast("Saved");
    });
  const test = () =>
    run(async () => {
      setAnswers([]);
      const wrong = await keep();
      return wrong || sendTest(shop.id, branch.id, setAnswers);
    });
  const anybody = Boolean(user.trim() || chat.trim());
  return (
    <Popup
      title={`Telegram: ${branch.name}`}
      yes="Save"
      off={busy || Boolean(bad) || !changed}
      why={bad || problem}
      onSubmit={save}
      buttons={
        <Button kind="line" icon="send" disabled={busy || Boolean(bad) || !anybody || !bot} onClick={test}>
          {changed ? "Save and test" : "Send a test"}
        </Button>
      }
    >
      <div className="grid2">
        <Field label="Telegram user ID" note={saved.user_why && user.trim() === saved.user && <small className="bad">{saved.user_why}</small>}>
          <Input inputMode="numeric" autoComplete="off" maxLength={15} placeholder="987654321" value={user} onChange={setUser} />
        </Field>
        <Field label="Telegram chat ID" note={saved.chat_why && chat.trim() === saved.chat && <small className="bad">{saved.chat_why}</small>}>
          <Input autoComplete="off" maxLength={21} placeholder="-1001234567890" value={chat} onChange={setChat} />
        </Field>
      </div>
      {bot ? (
        <p className="soft">
          The low reviews of {branch.name} go there. To get these numbers, send <b>/id</b> to @{bot}, in a private chat or in the group. A person has to press Start in the bot
          first.
        </p>
      ) : (
        <p className="note">The Telegram bot isn't set up yet, so nothing is sent.</p>
      )}
      <TestAnswers list={answers} />
    </Popup>
  );
}

// what became of a test alert, for each chat it went to (lib/telegram.js)
export const TestAnswers = ({ list }) =>
  list.length > 0 && (
    <ul className="answers" role="status">
      {list.map((a) => (
        <li key={a.call} className={a.state === "refused" ? "bad" : a.state === "arrived" ? "good" : "soft"}>
          {a.chat}: {a.state === "arrived" ? "it arrived" : a.state === "refused" ? a.why : "sending…"}
        </li>
      ))}
    </ul>
  );

// ── closing, opening again and deleting ──
export function askOpenBranch(shop, branch) {
  const n = openBranches(shop) + (branch.open ? -1 : 1);
  const price = `From the next payment: ${usd(shop.price * n)} a ${perWhat(shop)} for ${branchCount(n)}.`;
  const work = async () => (await change("superadmin_change_branch", { branch: branch.id, branch_name: branch.name, is_open: !branch.open })).error;
  confirm(
    branch.open
      ? { title: `Close ${branch.name}?`, text: `Its QR codes say it isn't taking reviews. The reviews it has stay. ${price}`, yes: "Close branch", red: true, work, done: `${branch.name} is closed` }
      : { title: `Reopen ${branch.name}?`, text: `Its QR codes take reviews again. ${price}`, yes: "Reopen", work, done: `${branch.name} takes reviews again` }
  );
}
export function askDeleteBranch(shop, branch) {
  if (shop.logins.some((l) => l.branch === branch.id)) {
    return confirm({ title: "Remove its login first", text: `${branch.name} still has a login.`, yes: "Open logins", work: () => go(shopHref(shop, "logins")) });
  }
  confirm({
    title: `Delete ${branch.name}?`,
    text: `This also deletes its ${plural(branch.n, "review")}. You can restore them for 14 days.`,
    word: branch.name,
    yes: "Delete branch",
    red: true,
    work: async () => (await change("superadmin_delete_branch", { branch: branch.id, typed: branch.name })).error,
    done: "Branch deleted",
  });
}
