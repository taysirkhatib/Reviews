import { useCallback, useEffect, useState } from "react";
import { getSession, levelOf, onAuthChange, roleOf } from "../src/core/auth";
import { isConfigured } from "../src/core/env";
import { listShops } from "./lib/shops";
import SignIn from "./SignIn";
import Shell from "./Shell";
import Overview from "./Overview";
import ShopPage from "./ShopPage";
import NewShop from "./NewShop";

// THE SUPER ADMIN SITE (admin.rately.com): Rately's own sign-in (password, then the 6-digit code), then
//   #/              Overview: every shop
//   #/shop/<slug>   one shop: branches, logins, features, billing, details
//   #/new           a new shop, step by step; #/new/<slug> carries on with one still setting up
export default function App() {
  const [session, setSession] = useState(undefined); // undefined while checking
  const [hash, setHash] = useState(window.location.hash);
  const [shops, setShops] = useState(null);
  const [loadError, setLoadError] = useState("");
  const ready = roleOf(session) === "superadmin" && levelOf(session) === "aal2";

  useEffect(() => {
    if (!isConfigured) return;
    getSession().then(setSession, () => setSession(null));
    return onAuthChange(setSession);
  }, []);

  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const reload = useCallback(async () => {
    const { data, error } = await listShops();
    setLoadError(error ? `Couldn't load the shops: ${error.message}` : "");
    if (!error) setShops(data);
  }, []);

  useEffect(() => {
    if (ready) reload();
  }, [ready, reload]);

  if (!isConfigured) return <p className="setup-note">Add the Supabase address and key to .env, then rebuild.</p>;
  if (session === undefined) return null;
  if (!ready) return <SignIn session={session} />;

  const [, page = "", slug = ""] = hash.match(/^#\/(shop|new)?\/?([a-z0-9-]*)/) || [];
  const shop = shops?.find((s) => s.slug === slug);
  return (
    <Shell page={page} shops={shops} email={session.user.email}>
      {loadError && <p className="msg error">{loadError}</p>}
      {!shops ? (
        !loadError && <p className="muted">Loading the shops…</p>
      ) : page === "new" ? (
        <NewShop key={slug} shop={shop} shops={shops} reload={reload} />
      ) : page === "shop" ? (
        <ShopPage key={slug} shop={shop} reload={reload} />
      ) : (
        <Overview shops={shops} />
      )}
    </Shell>
  );
}
