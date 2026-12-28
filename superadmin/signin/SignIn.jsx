import { useEffect, useRef, useState } from "react";
import { codeFactor, setUpCode } from "../../src/core/auth";
import { call } from "../lib/api";
import { ERRORS } from "../lib/errors";
import { askMe, enter, giveBackupCode, giveCode, leave, SESSION } from "../lib/session";
import { Field, Input } from "../ui/Form";
import { LogoR } from "../ui/Icon";
import { Button } from "../ui/Parts";
import { openPopup, useWork } from "../ui/Popup";
import BackupCodes from "../popups/BackupCodes";

// SIGNING IN: email and password, then the 6 digits of a codes app, or one of the backup codes when the phone is lost.
// The first time, the phone is connected first.
const star = (r) => `M0 ${-r}Q${r / 5} ${-r / 5} ${r} 0Q${r / 5} ${r / 5} 0 ${r}Q${-r / 5} ${r / 5} ${-r} 0Q${-r / 5} ${-r / 5} 0 ${-r}Z`;
// Rately's star in thin lines around the card, from the outside in: how big, and how clearly it shows
const STARS = [[1240, 0.16], [1060, 0.2], [900, 0.26], [760, 0.34], [640, 0.44], [535, 0.6], [445, 1]];

export default function SignIn() {
  const { state, codes } = SESSION.use();
  const [backup, setBackup] = useState(false);
  return (
    <main className="sign">
      <svg viewBox="-720 -450 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {STARS.map(([r, seen]) => (
          <path key={r} d={star(r)} strokeOpacity={seen} />
        ))}
      </svg>
      <div className="sign-card">
        <span className="logo">
          <i>
            <LogoR size={25} />
          </i>
          <span>
            <b>Rately</b>
            <small>Super admin</small>
          </span>
        </span>
        {state === "out" ? <PasswordStep /> : backup ? <BackupStep onApp={() => setBackup(false)} /> : <CodeStep onBackup={codes > 0 && (() => setBackup(true))} />}
      </div>
    </main>
  );
}

function Step({ title, yes, work, problem, onSubmit, children, foot }) {
  const form = useRef(null);
  useEffect(() => form.current.querySelector("input")?.focus(), []);
  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <h1>{title}</h1>
      {children}
      <p className="bad" role="alert">
        {work.problem || problem}
      </p>
      <Button type="submit" disabled={work.busy}>
        {yes}
      </Button>
      {foot && <p className="acts">{foot}</p>}
    </form>
  );
}

function PasswordStep() {
  const { note } = SESSION.use();
  const work = useWork();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const submit = () => work.run(async () => (email.trim() && password ? enter(email, password) : "Type your email and password"));
  return (
    <Step title="Sign in" yes="Continue" work={work} problem={note} onSubmit={submit}>
      <Field label="Email">
        <Input type="email" autoComplete="username" maxLength={120} value={email} onChange={setEmail} />
      </Field>
      <Field label="Password">
        <Input type="password" autoComplete="current-password" maxLength={72} value={password} onChange={setPassword} />
      </Field>
    </Step>
  );
}

const Back = () => (
  <Button kind="text" onClick={() => leave()}>
    Back
  </Button>
);

function CodeStep({ onBackup }) {
  const work = useWork();
  const [factor, setFactor] = useState(null); // { id, qr, secret }: the last two only while a phone is being connected
  const [digits, setDigits] = useState("");
  const { run } = work;
  useEffect(() => {
    run(async () => {
      const { factorId, error } = await codeFactor();
      if (factorId) return void setFactor({ id: factorId });
      if (error) return ERRORS.offline;
      const made = await setUpCode();
      if (made.error) return ERRORS.unknown;
      setFactor({ id: made.factorId, qr: made.qr, secret: made.secret });
    });
  }, []); // once, when this step opens

  const submit = (typed = digits) =>
    work.run(async () => {
      if (!/^\d{6}$/.test(typed)) return "Type the 6 digits";
      if (!factor) return ERRORS.offline;
      const wrong = await giveCode(factor.id, typed);
      if (wrong) return wrong;
      if (!factor.qr) return "";
      // the first time: codes to get in without this phone
      const { data } = await call("superadmin_new_codes");
      if (data) openPopup(<BackupCodes list={data} />);
      askMe(); // so the account page counts them
      return "";
    });
  // six digits that came while something was still being asked (a password manager is quick) go in as soon as that is done
  const early = useRef(false);
  useEffect(() => {
    if (!early.current || work.busy) return;
    early.current = false;
    submit();
  }, [work.busy]);
  return (
    <Step
      title={factor?.qr ? "Connect your phone" : "Your 6-digit code"}
      yes="Sign in"
      work={work}
      onSubmit={() => submit()}
      foot={
        <>
          <Back />
          {onBackup && !factor?.qr && (
            <Button kind="text" onClick={onBackup}>
              Use a backup code
            </Button>
          )}
        </>
      }
    >
      {factor?.qr && <Scan {...factor} />}
      <Field label="From the codes app on your phone">
        <Input
          className="digits"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={digits}
          onChange={(typed) => {
            const next = typed.replace(/\D/g, "");
            setDigits(next);
            if (next.length !== 6) return;
            if (work.busy) early.current = true;
            else submit(next);
          }}
        />
      </Field>
    </Step>
  );
}

// the picture to scan with the codes app, and the same as a key to type
export const Scan = ({ qr, secret }) => (
  <div className="scan">
    <img src={qr} alt="QR code for your codes app" width="168" height="168" />
    <p>
      Scan this with a codes app, such as Google Authenticator. Or type this key in it:
      <code>{secret.match(/.{1,4}/g).join(" ")}</code>
    </p>
  </div>
);

function BackupStep({ onApp }) {
  const work = useWork();
  const [code, setCode] = useState("");
  const submit = () => work.run(async () => (/^[a-z]{4}-?[a-z]{4}$/i.test(code.trim()) ? giveBackupCode(code.trim()) : "A backup code has 8 letters"));
  return (
    <Step
      title="A backup code"
      yes="Sign in"
      work={work}
      onSubmit={submit}
      foot={
        <>
          <Back />
          <Button kind="text" onClick={onApp}>
            Use the codes app
          </Button>
        </>
      }
    >
      <Field label="One of the codes you saved">
        <Input className="digits" autoComplete="off" autoCapitalize="none" spellCheck="false" maxLength={9} placeholder="xxxx-xxxx" value={code} onChange={setCode} />
      </Field>
    </Step>
  );
}
