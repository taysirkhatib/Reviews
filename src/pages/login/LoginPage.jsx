import { useState } from "react";
import AppBar from "../../shared/components/AppBar";
import Card from "../../shared/components/Card";
import Icon from "../../shared/components/Icon";
import { signIn } from "../../shared/lib/api";
import "../../shared/styles/card.css";
import "./LoginPage.css";

// OWNER LOGIN. On success the auth listener in DashboardPage swaps in the dashboard.
export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setFailed(false);
      return setMessage("Enter your email and password.");
    }

    setBusy(true);
    setFailed(false);
    setMessage("");
    try {
      const { error } = await signIn(email.trim(), password);
      if (error) {
        setFailed(true);
        setMessage(error.message);
      }
    } catch (err) {
      setMessage(`Could not reach Supabase: ${err.message}`);
    }
    setBusy(false);
  }

  return (
    <Card className="rate login">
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
        <button className="btn" type="submit" disabled={busy}>
          {busy && <span className="spin" aria-hidden="true" />}
          {busy ? "SIGNING IN…" : "SIGN IN"}
        </button>
      </form>

      <p className={failed ? "msg error" : "msg"} key={message}>
        {message}
      </p>
      <button className="lnk back stagger" style={{ "--i": 3 }} onClick={() => { window.location.hash = "#/"; }}>
        ← BACK TO RATING PAGE
      </button>
    </Card>
  );
}
