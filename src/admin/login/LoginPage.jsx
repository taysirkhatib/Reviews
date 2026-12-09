import { useEffect, useState } from "react";
import AppBar from "../../ui/AppBar";
import RateCard from "../../customer/components/RateCard";
import Icon from "../../ui/Icon";
import { signIn } from "../../core/auth";
import { clearFailures, lockNow, lockedUntil, recordFailure } from "./loginLock";
import "../../ui/styles/card.css";
import "./LoginPage.css";

const WRONG = "Wrong email or password.";
const OFFLINE = "Couldn't connect. Check the internet connection and try again.";
// the sign-in hook in supabase/roles.sql; it only runs after a correct password, so showing it leaks nothing
const NO_ROLE = "This account has no access yet. Ask the administrator to give it a role.";

// What kind of failure Supabase reported. Every wrong email / password / unconfirmed account reads the same
// (WRONG), so the page never tells a stranger whether an email has an account.
function kindOf(error) {
  if (error.name === "AuthRetryableFetchError" || error.status === 0) return "offline";
  if (error.status === 429 || error.code === "over_request_rate_limit") return "busy";
  if (/has no access/i.test(error.message || "")) return "no-role";
  return "wrong";
}

const clock = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// LOGIN for the owner area (/#/login). On success the auth listener in admin/AdminArea.jsx shows the right page.
// After 5 wrong passwords the form waits 1 minute (loginLock.js).
export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [until, setUntil] = useState(lockedUntil);
  const [now, setNow] = useState(Date.now);
  const locked = until > now;

  // tick the countdown while waiting; when it ends, the form opens again
  useEffect(() => {
    if (!until) return undefined;
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= until) {
        setUntil(0);
        setMessage("");
        setFailed(false);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);

  function startWait(at) {
    setUntil(at);
    setNow(Date.now());
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy || locked) return;
    if (!email.trim() || !password) {
      setFailed(false);
      return setMessage("Enter your email and password.");
    }

    setBusy(true);
    setFailed(false);
    setMessage("");
    try {
      const { error } = await signIn(email.trim(), password);
      if (!error) clearFailures();
      else {
        const kind = kindOf(error);
        if (kind === "offline") setMessage(OFFLINE);
        else if (kind === "no-role") setMessage(NO_ROLE);
        else if (kind === "busy") {
          setFailed(true);
          startWait(lockNow().until);
        } else {
          setFailed(true);
          const result = recordFailure();
          if (result.until) startWait(result.until);
          else setMessage(result.left <= 2 ? `${WRONG} ${result.left} ${result.left === 1 ? "try" : "tries"} left before a 1-minute wait.` : WRONG);
        }
      }
    } catch {
      setMessage(OFFLINE);
    }
    setBusy(false);
  }

  return (
    <RateCard className="login">
      <AppBar />
      <p className="sub2 stagger" style={{ "--i": 1 }}>OWNER LOGIN</p>

      <form onSubmit={handleSubmit} className="stagger" style={{ "--i": 2 }}>
        <div className="field">
          <Icon name="mail" />
          <input
            type="email"
            placeholder="Email"
            autoComplete="username"
            aria-invalid={failed}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="field has-eye">
          <Icon name="lock" />
          <input
            type={reveal ? "text" : "password"}
            placeholder="Password"
            autoComplete="current-password"
            aria-invalid={failed}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <button
            type="button"
            className="eye"
            aria-label={reveal ? "Hide password" : "Show password"}
            onClick={() => setReveal((r) => !r)}
          >
            <Icon name={reveal ? "eyeOff" : "eye"} />
          </button>
        </div>
        <button className="btn" type="submit" disabled={busy || locked}>
          {busy && <span className="spin" aria-hidden="true" />}
          {busy ? "SIGNING IN…" : locked ? `TRY AGAIN IN ${clock(until - now)}` : "SIGN IN"}
        </button>
      </form>

      <p className={failed || locked ? "msg error" : "msg"} key={locked ? "locked" : message} role="status">
        {locked ? "Too many wrong tries. Wait a minute, then try again." : message}
      </p>
      <button className="lnk back stagger" style={{ "--i": 3 }} onClick={() => { window.location.hash = "#/"; }}>
        ← BACK TO RATING PAGE
      </button>
    </RateCard>
  );
}
