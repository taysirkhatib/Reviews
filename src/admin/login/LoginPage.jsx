import { useEffect, useState } from "react";
import AppBar from "../../ui/AppBar";
import RateCard from "../../customer/components/RateCard";
import Icon from "../../ui/Icon";
import { signIn } from "../../core/auth";
import { SHOP } from "../../core/shop";
import { loginEmail } from "../../core/usernames";
import { clearFailures, lockNow, lockedUntil, recordFailure } from "./loginLock";
import { LOGIN, loginFailure } from "../../errors";
import "../../ui/styles/card.css";
import "./LoginPage.css";

const clock = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// LOGIN for the owner area (/#/login). On success the auth listener in admin/AdminArea.jsx shows the right page.
// After 5 wrong passwords the form waits 1 minute (loginLock.js).
export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [keep, setKeep] = useState(true);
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
    if (!username.trim() || !password) {
      setFailed(false);
      return setMessage("Enter your username and password.");
    }

    setBusy(true);
    setFailed(false);
    setMessage("");
    try {
      const { error } = await signIn(loginEmail(username, SHOP.slug), password, keep);
      if (!error) clearFailures();
      else {
        const kind = loginFailure(error);
        if (kind === "offline") setMessage(LOGIN.offline);
        else if (kind === "no-role") setMessage(LOGIN.noRole);
        else if (kind === "paused") setMessage(LOGIN.paused);
        else if (kind === "busy") {
          setFailed(true);
          startWait(lockNow().until);
        } else {
          setFailed(true);
          const result = recordFailure();
          if (result.until) startWait(result.until);
          else setMessage(result.left <= 2 ? LOGIN.triesLeft(result.left) : LOGIN.wrong);
        }
      }
    } catch {
      setMessage(LOGIN.offline);
    }
    setBusy(false);
  }

  return (
    <RateCard className="login">
      <AppBar />
      <p className="sub2 stagger" style={{ "--i": 1 }}>OWNER LOGIN</p>

      <form onSubmit={handleSubmit} className="stagger" style={{ "--i": 2 }}>
        <div className="field">
          <Icon name="user" />
          <input
            type="text"
            placeholder="Username"
            aria-label="Username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck="false"
            aria-invalid={failed}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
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
        <label className="keep">
          <input type="checkbox" checked={keep} onChange={(event) => setKeep(event.target.checked)} />
          Keep me signed in
        </label>
        <button className="btn" type="submit" disabled={busy || locked}>
          {busy && <span className="spin" aria-hidden="true" />}
          {busy ? "SIGNING IN…" : locked ? `TRY AGAIN IN ${clock(until - now)}` : "SIGN IN"}
        </button>
      </form>

      <p className={failed || locked ? "msg error" : "msg"} key={locked ? "locked" : message} role="status">
        {locked ? LOGIN.locked : message}
      </p>
      <button className="lnk back stagger" style={{ "--i": 3 }} onClick={() => { window.location.hash = "#/"; }}>
        ← BACK TO RATING PAGE
      </button>
    </RateCard>
  );
}
