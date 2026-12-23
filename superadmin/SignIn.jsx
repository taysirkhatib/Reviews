import { useEffect, useRef, useState } from "react";
import { checkCode, codeFactor, roleOf, setUpCode, signIn, signOut } from "../src/core/auth";
import { LOGIN, loginFailure } from "../src/errors";
import { Star } from "./Shell";

// SIGN-IN, in two steps: email and password, then the 6-digit code from an authenticator app. The first time, it
// shows a QR code to set the app up. There are no recovery codes: a lost phone is fixed in the database (README).
export default function SignIn({ session }) {
  return (
    <div className="signin">
      <section className="side" aria-label="Rately">
        <span className="logo">
          <span className="mark">
            <Star size={22} />
          </span>
          <b>Rately</b>
        </span>
        <svg className="art" viewBox="0 0 400 400" aria-hidden="true">
          <path d="M200 30l50 104 115 16-83 80 20 114-102-54-102 54 20-114-83-80 115-16z" />
          <path d="M200 80l36 75 83 12-60 58 14 82-73-39-73 39 14-82-60-58 83-12z" />
          <path className="gold" d="M200 130l22 46 51 7-37 36 9 50-45-24-45 24 9-50-37-36 51-7z" />
        </svg>
        <div>
          <span className="kicker">Super admin</span>
          <h2>Every shop on Rately, in one place.</h2>
          <p>Only for the Rately team.</p>
        </div>
        <span className="host">{window.location.host}</span>
      </section>
      <main className="form">
        {!session ? <PasswordStep /> : roleOf(session) !== "superadmin" ? <NotSuperAdmin /> : <CodeStep />}
      </main>
    </div>
  );
}

function PasswordStep() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!email.trim() || !password) return setMessage("Enter your email and password.");
    setBusy(true);
    setMessage("");
    try {
      const { error } = await signIn(email.trim(), password);
      if (error) {
        const kind = loginFailure(error);
        setMessage({ offline: LOGIN.offline, busy: LOGIN.locked, "no-role": LOGIN.noRole }[kind] || LOGIN.wrong);
      }
    } catch {
      setMessage(LOGIN.offline);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit}>
      <header>
        <h1>Sign in</h1>
        <p>Step 1 of 2 · your email and password</p>
      </header>
      <label className="field">
        Email
        <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">
        Password
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <button className="btn wide" type="submit" disabled={busy}>
        {busy ? "Checking…" : "Continue"}
      </button>
      <p className="msg error" role="status">
        {message}
      </p>
    </form>
  );
}

function CodeStep() {
  const [setup, setSetup] = useState(null); // { factorId, qr, secret, first }
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const boxes = useRef([]);

  useEffect(() => {
    let alive = true;
    codeFactor()
      .then(async ({ factorId, error }) => {
        if (error) throw error;
        const next = factorId ? { factorId, first: false } : { ...(await setUpCode()), first: true };
        if (next.error || !next.factorId) throw next.error || new Error("no authenticator");
        if (alive) setSetup(next);
      })
      .catch(() => alive && setMessage(LOGIN.offline));
    return () => {
      alive = false;
    };
  }, []);

  // typing or pasting fills the boxes from `index` on; the cursor moves to the next empty one
  function fill(index, text) {
    const typed = text.replace(/\D/g, "").slice(0, 6 - index).split("");
    if (!typed.length) return setDigits((d) => d.map((v, i) => (i === index ? "" : v)));
    const next = digits.map((v, i) => (i >= index && i < index + typed.length ? typed[i - index] : v));
    setDigits(next);
    boxes.current[Math.min(index + typed.length, 5)]?.focus();
    if (next.every(Boolean)) send(next.join(""));
  }

  async function send(code) {
    if (busy || !setup) return;
    setBusy(true);
    setMessage("");
    const { error } = await checkCode(setup.factorId, code);
    setBusy(false);
    if (error) {
      setDigits(["", "", "", "", "", ""]);
      boxes.current[0]?.focus();
      setMessage(error.status === 0 ? LOGIN.offline : LOGIN.codeWrong);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (digits.every(Boolean)) send(digits.join(""));
      }}
    >
      <header>
        <h1>{setup?.first ? "Set up 2-step sign-in" : "Enter your code"}</h1>
        <p>
          {setup?.first
            ? "Once only. Scan this with Google Authenticator, Microsoft Authenticator or Authy, then type the code it shows."
            : "Step 2 of 2 · open your authenticator app and type the 6-digit code for Rately."}
        </p>
      </header>
      {setup?.first && (
        <div className="qr-box">
          <img src={setup.qr} alt="QR code for the authenticator app" width="132" height="132" />
          <div>
            <b>Can&apos;t scan?</b>
            <span>Type this key in the app:</span>
            <code>{setup.secret}</code>
          </div>
        </div>
      )}
      <fieldset className="digits" disabled={!setup || busy}>
        <legend>6-digit code</legend>
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => (boxes.current[i] = el)}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`Digit ${i + 1}`}
            value={digit}
            onChange={(e) => fill(i, digit ? e.target.value.replace(digit, "") : e.target.value)}
            onPaste={(e) => {
              e.preventDefault();
              fill(i, e.clipboardData.getData("text"));
            }}
            onKeyDown={(e) => e.key === "Backspace" && !digit && i > 0 && boxes.current[i - 1].focus()}
          />
        ))}
      </fieldset>
      <button className="btn wide" type="submit" disabled={!setup || busy || !digits.every(Boolean)}>
        {busy ? "Checking…" : "Sign in"}
      </button>
      <p className="msg error" role="status">
        {message}
      </p>
      <button type="button" className="link" onClick={signOut}>
        ← Back
      </button>
    </form>
  );
}

function NotSuperAdmin() {
  return (
    <div>
      <header>
        <h1>No access here</h1>
        <p>This account isn&apos;t Rately&apos;s super admin. Shop owners sign in on their shop&apos;s own address.</p>
      </header>
      <button type="button" className="btn wide" onClick={signOut}>
        Sign out
      </button>
    </div>
  );
}
