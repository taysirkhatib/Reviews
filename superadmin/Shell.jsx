import { signOut } from "../src/core/auth";
import { stateOf } from "./lib/shops";

export const Star = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
  </svg>
);

// THE FRAME: the dark menu on the left (Overview, New shop, who is signed in) and the page beside it.
export default function Shell({ page, shops, email, children }) {
  const due = (shops || []).filter((shop) => stateOf(shop) === "due").length;
  return (
    <div className="sa">
      <aside className="nav">
        <a className="logo" href="#/">
          <span className="mark">
            <Star />
          </span>
          <span>
            <b>Rately</b>
            <small>Super admin</small>
          </span>
        </a>
        <nav aria-label="Super admin">
          <a href="#/" aria-current={page !== "new" ? "page" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            Shops
            {shops && <span className="count">{shops.length}</span>}
            {due > 0 && (
              <span className="count due" title={`${due} payment${due === 1 ? "" : "s"} due`}>
                {due}
              </span>
            )}
          </a>
          <a href="#/new" aria-current={page === "new" ? "page" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v8M8 12h8" />
            </svg>
            New shop
          </a>
        </nav>
        <div className="me">
          <span className="avatar">SA</span>
          <span className="who">
            <b>{email}</b>
            <small>2-step sign-in on</small>
          </span>
          <button type="button" className="out" onClick={signOut} title="Sign out" aria-label="Sign out">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />
            </svg>
          </button>
        </div>
      </aside>
      <main className="page">{children}</main>
    </div>
  );
}
