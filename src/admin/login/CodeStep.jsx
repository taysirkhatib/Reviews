import { useEffect, useState } from "react";
import AppBar from "../../ui/AppBar";
import RateCard from "../../customer/components/RateCard";
import Icon from "../../ui/Icon";
import { checkCode, codeFactor, setUpCode, signOut } from "../../core/auth";
import { LOGIN } from "../../errors";
import "../../ui/styles/card.css";
import "./LoginPage.css";

// THE SUPER ADMIN'S SECOND STEP, after the password: the 6-digit code from an authenticator app (Google
// Authenticator, 1Password, …). The first time it shows a QR code to set the app up. A right code turns the
// sign-in into "aal2" and admin/AdminArea.jsx then shows the dashboard.
export default function CodeStep() {
  const [setup, setSetup] = useState(null); // { factorId, qr, secret, first }
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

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

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy || !setup || code.length !== 6) return;
    setBusy(true);
    setMessage("");
    const { error } = await checkCode(setup.factorId, code);
    setBusy(false);
    if (error) {
      setFailed(true);
      setCode("");
      setMessage(error.status === 0 ? LOGIN.offline : LOGIN.codeWrong);
    }
  }

  return (
    <RateCard className="login">
      <AppBar />
      <p className="sub2 stagger" style={{ "--i": 1 }}>2-STEP SIGN-IN</p>
      {setup?.first && (
        <div className="no-access stagger" style={{ "--i": 2 }}>
          <p>Scan this with an authenticator app on your phone, then type the 6-digit code it shows.</p>
          <img className="code-qr" src={setup.qr} alt="QR code for the authenticator app" />
          <p className="muted">
            Can&apos;t scan? Type this key in the app: <b className="code-key">{setup.secret}</b>
          </p>
        </div>
      )}
      <form onSubmit={handleSubmit} className="stagger" style={{ "--i": 3 }}>
        <div className="field">
          <Icon name="lock" />
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6-digit code"
            aria-label="6-digit code"
            aria-invalid={failed}
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            disabled={!setup}
          />
        </div>
        <button className="btn" type="submit" disabled={busy || !setup || code.length !== 6}>
          {busy && <span className="spin" aria-hidden="true" />}
          {busy ? "CHECKING…" : "CONTINUE"}
        </button>
      </form>
      <p className={failed ? "msg error" : "msg"} key={message} role="status">
        {message}
      </p>
      <button className="lnk back stagger" style={{ "--i": 4 }} onClick={signOut}>
        ← SIGN OUT
      </button>
    </RateCard>
  );
}
