import AppBar from "../../ui/AppBar";
import RateCard from "../../customer/components/RateCard";
import Icon from "../../ui/Icon";
import { signOut } from "../../core/auth";
import "../../ui/styles/card.css";
import "./LoginPage.css";

// Signed in, but the account has no role. Once the sign-in hook (supabase/migrations/001_shops.sql) is switched on,
// such accounts are refused at the login page and never get here; this screen remains as a backstop (hook not
// switched on yet, or a session from before the role was removed).
// otherShop: the account belongs to another shop, so it may not open this shop's dashboard.
export default function NoAccess({ email, otherShop = false }) {
  return (
    <RateCard className="login">
      <AppBar />
      <p className="sub2 stagger" style={{ "--i": 1 }}>NO ACCESS YET</p>
      <div className="no-access stagger" style={{ "--i": 2 }}>
        <span className="no-access-icon">
          <Icon name="lock" size={20} />
        </span>
        <p>
          <b>{email}</b> is signed in, but{" "}
          {otherShop ? "this account belongs to another shop." : "this account hasn't been given access to the dashboard."}
        </p>
        <p className="muted">
          {otherShop ? "Sign in at your own shop's address." : "Ask the administrator to give it the owner role, then sign in again."}
        </p>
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
