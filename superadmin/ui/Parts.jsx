import { useEffect, useRef } from "react";
import { tryAgain } from "../lib/ask";
import { STATES } from "../lib/choices";
import { can } from "../lib/me";
import { initials } from "../lib/text";
import { lookOf } from "../lib/shops";
import { readable } from "../lib/colours";
import Icon from "./Icon";

// SMALL PARTS EVERY PAGE USES. `need` on a button: it isn't there for an admin who can't use it (lib/me.js).

export const Button = ({ kind = "", icon, need, children, className = "", ...rest }) =>
  can(need) && (
    <button type="button" className={`btn ${kind} ${className}`.trim()} {...rest}>
      {icon && <Icon name={icon} size={17} />}
      {children}
    </button>
  );
export const LinkButton = ({ kind = "", icon, need, children, className = "", ...rest }) =>
  can(need) && (
    <a className={`btn ${kind} ${className}`.trim()} {...rest}>
      {icon && <Icon name={icon} size={17} />}
      {children}
    </a>
  );
export const IconButton = ({ icon, label, need, ...rest }) =>
  can(need) && (
    <button type="button" className="ib" aria-label={label} title={label} {...rest}>
      <Icon name={icon} size={17} />
    </button>
  );

// where something stands
export const Mark = ({ state, children }) => <span className={`st ${state}`}>{children || STATES[state]}</span>;
export const OnOff = ({ on }) => <Mark state={on ? "active" : "suspended"}>{on ? "On" : "Off"}</Mark>;

export const Head = ({ title, note, children }) => (
  <header className="head">
    <div>
      <h1>{title}</h1>
      {note && <p>{note}</p>}
    </div>
    {children && <div className="acts">{children}</div>}
  </header>
);
export const Card = ({ title, acts, className = "", children, ...rest }) => (
  <section className={`card ${className}`.trim()} {...rest}>
    {title && (
      <header>
        <h2>{title}</h2>
        {acts && <div className="acts">{acts}</div>}
      </header>
    )}
    {children}
  </section>
);
export const Empty = ({ children }) => <p className="empty">{children}</p>;
export const Problem = ({ children, again }) => (
  <p className="bad" role="alert">
    {children}{" "}
    {again && (
      <button type="button" className="link" onClick={again}>
        Try again
      </button>
    )}
  </p>
);

// links under a title: [address, name, is it open]
export function Tabs({ links, label, className = "tabs" }) {
  const nav = useRef(null);
  const current = links.find(([, , on]) => on)?.[0];
  // on a phone the row scrolls: the open one is in view
  useEffect(() => {
    const row = nav.current;
    const on = row.querySelector("[aria-current]");
    if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  }, [current]);
  return (
    <nav className={className} aria-label={label} ref={nav}>
      {links.map(([href, name, on]) => (
        <a key={href} href={href} aria-current={on ? "page" : undefined}>
          {name}
        </a>
      ))}
    </nav>
  );
}

// two lines in a cell, or in a list
export const Pair = ({ first, second }) => (
  <>
    <b>{first}</b>
    {second && <small>{second}</small>}
  </>
);
// the same with a logo, a face or an icon in front
export const Who = ({ pic, first, second }) => (
  <span className="who">
    {pic}
    <span>
      <Pair first={first} second={second} />
    </span>
  </span>
);
// [name, value]; an empty value shows a dash
export const Facts = ({ rows }) => (
  <dl className="facts">
    {rows.filter(Boolean).map(([name, value]) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>{value || "–"}</dd>
      </div>
    ))}
  </dl>
);
// on a phone a long address breaks after the @
export function Mail({ children }) {
  const [name, host] = String(children).split("@");
  return host ? (
    <>
      {name}@<wbr />
      {host}
    </>
  ) : (
    children
  );
}

// a shop's logo in a small tile: its picture, or its first letter in its own colours and lettering
export function ShopLogo({ shop, look = lookOf(shop), size = 36 }) {
  const { page, stars, button, font, title, logo } = look;
  const colour = readable(stars, page) < 4.5 ? button : stars;
  return (
    <span className="tile" style={{ "--t": `${size}px`, backgroundColor: page, color: colour, fontFamily: `'${font}'` }} aria-hidden="true">
      {logo ? <img src={logo} alt="" /> : initials(title || shop.name, 1)}
    </span>
  );
}
export const Face = ({ name }) => (
  <span className="tile face" aria-hidden="true">
    {initials(name)}
  </span>
);
export const Dot = ({ icon }) => (
  <i className="dot-ic">
    <Icon name={icon} size={15} />
  </i>
);

// ── numbers ──
// five stars filled up to `value` (4.4 fills the fifth by 40%)
export const StarRow = ({ value, size = 16 }) => (
  <span
    className="stars"
    role="img"
    aria-label={value ? `${value.toFixed(1)} of 5 stars` : "No reviews"}
    style={{ "--fill-to": `${((value || 0) / 5) * 100}%`, "--s": `${size}px` }}
  >
    <span />
    <span />
  </span>
);
// an average with a small star after it, for a cell of a table
export const starred = (value) => (value === null || value === undefined ? "–" : <span className="avg">{value.toFixed(1)}</span>);
// how much a number moved
export function Change({ now, before, digits = 1, suffix = "" }) {
  if (now === null || before === null) return null;
  const moved = Number((now - before).toFixed(digits));
  if (!moved) return <span className="move">same</span>;
  return (
    <span className={`move ${moved > 0 ? "up" : "down"}`}>
      <Icon name={moved > 0 ? "up" : "down"} size={13} />
      {Math.abs(moved).toFixed(digits)}
      {suffix}
    </span>
  );
}
export const Meter = ({ part }) => (
  <span className="meter">
    <i style={{ width: `${Math.max(0, Math.min(100, part * 100))}%` }} />
  </span>
);
// rows of "name, bar, number": { name, part (0 to 1), value }
export const BarRows = ({ rows }) => (
  <ul className="bars">
    {rows.map((row, i) => (
      <li key={row.id ?? i}>
        <span className="b-name">{row.name}</span>
        <span className="b-track">
          <i style={{ width: `${Math.max(0, Math.min(100, row.part * 100))}%` }} />
        </span>
        <span className="b-num">{row.value}</span>
      </li>
    ))}
  </ul>
);

// ── while something loads ──
// until its answer is there: grey lines, or what went wrong
export const Waiting = ({ error, count, again = tryAgain }) => (error ? <Problem again={again}>{error}</Problem> : <Lines count={count} />);
export const Lines = ({ count = 4 }) => (
  <div aria-busy="true" aria-label="Loading">
    {Array.from({ length: count }, (_, i) => (
      <p key={i} className="sk" />
    ))}
  </div>
);
