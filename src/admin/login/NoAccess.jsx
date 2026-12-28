import AppBar from "../../ui/AppBar";
import RateCard from "../../customer/components/RateCard";
import Icon from "../../ui/Icon";
import { signOut } from "../../core/auth";
import "../../ui/styles/card.css";
import "./LoginPage.css";

const WHY = {
  none: ["this account hasn't been given access to the dashboard.", "Please contact Rately, then sign in again."],
  shop: ["this account belongs to another shop.", "Sign in at your own shop's address."],
  superadmin: ["this account is for the super admin site.", "Sign in there instead."],
};

// Signed in, but this dashboard isn't for them. why: "shop" (an account of another shop), "superadmin" (it has its own
// site) or "none" (no role). Once the sign-in hook (supabase/migrations/001_shops.sql) is switched on, accounts without a
// role are refused at the login page; this screen remains for a session from before the role was removed.
export default function NoAccess({ username, why = "none" }) {
  const [text, help] = WHY[why];
  return (
    <RateCard className="login">
      <AppBar />
      <p className="sub2 stagger" style={{ "--i": 1 }}>NO ACCESS YET</p>
      <div className="no-access stagger" style={{ "--i": 2 }}>
        <span className="no-access-icon">
          <Icon name="lock" size={20} />
        </span>
        <p>
          <b>{username}</b> is signed in, but {text}
        </p>
        <p className="muted">{help}</p>
      </div>
      <button className="btn stagger" style={{ "--i": 3 }} onClick={signOut}>
        SIGN OUT
      </button>
      <button className="lnk back stagger" style={{ "--i": 4 }} onClick={() => { window.location.hash = "#/"; }}>
        ← BACK TO RATING PAGE
      </button>
    </RateCard>
  );
}
