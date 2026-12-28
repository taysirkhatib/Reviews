import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BRAND } from "../../../../core/brand";
import { formatAverage } from "../../../../core/format";
import { isOut, liveStates, moodOf, newFloor, tablesOf, titleOf, weekStates } from "../../../../floor/floor";
import FloorScene, { FloorFrame, MoodFace, hasLight } from "../../../../floor/FloorScene";
import Icon from "../../../../ui/Icon";
import { pageZoom } from "../../../../ui/zoom";
import useRoomLight, { LIGHTS } from "./roomLight";

const LIST_KEY = `${BRAND.id}_tables_list`; // the list on the right was hidden on this device
const LATEST = 9;
const NEUTRAL = { mood: "none", k: 0, avg: 0, n: 0, marks: [] };
const mean = (list) => list.reduce((sum, r) => sum + r.score, 0) / list.length;
const guests = (n) => `${n} ${n === 1 ? "guest" : "guests"}`;
function ago(at, now) {
  const minutes = Math.floor((now - at) / 60000);
  if (minutes < 1) return "just now";
  return minutes < 60 ? `${minutes} min ago` : `${Math.round(minutes / 60)} h ago`;
}
const listHidden = () => {
  try {
    return window.localStorage.getItem(LIST_KEY) === "hidden";
  } catch {
    return false;
  }
};

// THE LIVE FLOOR: the drawing with its tables lit, one table opened over it, the latest ratings beside it and today's numbers
// under it. THIS WEEK shows every table in the colour of its last 7 days instead.
export default function LiveFloor({ floor: saved, live, design, theme, slot, onEdit, onCodes }) {
  const floor = useMemo(() => saved || newFloor(), [saved]);
  const [week, setWeek] = useState(false);
  const [open, setOpen] = useState(null); // the table opened over the floor
  const [list, setList] = useState(() => !listHidden());
  const [light, setLight] = useRoomLight();
  const [full, box, setFull] = useFullScreen();

  const { ratings, now } = live;
  const states = useMemo(() => (week ? weekStates(floor, live.week) : liveStates(floor, ratings, now)), [week, floor, live.week, ratings, now]);
  const tables = tablesOf(floor);
  const opened = tables.find((t) => t.id === open) || null;
  const pick = (id) => setOpen((was) => (id === was ? null : id));
  const showList = (on) => {
    setList(on);
    try {
      window.localStorage.setItem(LIST_KEY, on ? "shown" : "hidden");
    } catch {
      /* storage blocked: until the page closes */
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const count = (mood, some = tables) => some.filter((t) => states.get(t.id)?.mood === mood).length;
  const outside = floor.out?.on === true;
  const areas = outside ? [["Outdoor", tables.filter(isOut)], ["Indoor", tables.filter((t) => !isOut(t))]] : [["", tables]];
  const place = (t) => (outside ? (isOut(t) ? "Outdoor" : "Indoor") : "");
  const lamps = hasLight(design);
  const beside = list && !full && tables.length > 0;
  return (
    <>
      {slot &&
        createPortal(
          <>
            <div className="tbl-seg" role="group" aria-label="Period">
              <button type="button" aria-pressed={!week} onClick={() => setWeek(false)}>
                <i className="tbl-dot" />
                LIVE
              </button>
              <button type="button" aria-pressed={week} onClick={() => setWeek(true)}>THIS WEEK</button>
            </div>
            {!list && tables.length > 0 && (
              <button type="button" className="tbtn" onClick={() => showList(true)}>{week ? "ALL TABLES" : "LATEST"}</button>
            )}
            {tables.length > 0 && (
              <button type="button" className="tbtn with-icon" onClick={onCodes}>
                <Icon name="qr" size={14} />
                QR CODES
              </button>
            )}
            <button type="button" className="tbtn with-icon" onClick={onEdit}>
              <Icon name="edit" size={14} />
              EDIT TABLES
            </button>
            <button type="button" className="tbtn theme-btn tbl-full-btn" aria-label="Full screen" title="Full screen" onClick={() => setFull(true)}>
              <Icon name="expand" size={16} />
            </button>
          </>,
          slot
        )}
      <div ref={box} className={`tbl-live${beside ? "" : " alone"}${full ? " full" : ""}`}>
        <FloorFrame
          design={design}
          side={theme}
          light={lamps ? light : undefined}
          className="panel"
          drawing={
            <>
              <FloorScene design={design} floor={floor} states={states} selected={open} onPick={pick} fresh={!week} words={week ? "not rated this week" : "neutral"} />
              {opened && (
                <TableCard key={open} table={opened} place={place(opened)} state={states.get(open) || NEUTRAL} week={week} rules={floor.rules} now={now} onClose={() => setOpen(null)} />
              )}
            </>
          }
        >
          {!tables.length && (
            <div className="tbl-none">
              <p>No tables yet.</p>
              <button type="button" className="tbtn primary" onClick={onEdit}>ADD TABLES</button>
            </div>
          )}
          <footer className={`tbl-tally${lamps ? " two" : ""}${outside ? " areas" : ""}`}>
            {areas.map(([name, some]) => (
              <p key={name}>
                {name && <b>{name}</b>}
                {[["happy", "happy"], ["okay", "okay"], ["unhappy", "unhappy"], ["none", week ? "not rated" : "neutral"]].map(([mood, word]) => (
                  <span key={mood} className={`tbl-key ${mood}`}>
                    <i />
                    <b>{count(mood, some)}</b> {word}
                  </span>
                ))}
              </p>
            ))}
            {lamps && (
              <div className="tbl-seg tbl-light" role="group" aria-label="Light">
                {LIGHTS.map(([key, icon, word]) => (
                  <button key={key} type="button" aria-pressed={light === key} onClick={() => setLight(key)}>
                    <Icon name={icon} size={14} />
                    {word}
                  </button>
                ))}
              </div>
            )}
          </footer>
          {full && (
            <button type="button" className="tbl-round tbl-out" aria-label="Leave full screen" title="Leave full screen" onClick={() => setFull(false)}>
              <Icon name="shrink" size={16} />
            </button>
          )}
        </FloorFrame>
        {beside && (
          <aside className="panel tbl-side" aria-label={week ? "Tables this week" : "Latest ratings"}>
            <header>
              <h3>{week ? "THIS WEEK" : "LATEST"}</h3>
              <button type="button" className="tbl-round small" aria-label="Hide this list" title="Hide" onClick={() => showList(false)}>
                <Icon name="chevronRight" size={15} />
              </button>
            </header>
            {week ? <Ranking tables={tables} states={states} onOpen={pick} /> : <Latest tables={tables} place={place} states={states} now={now} onOpen={pick} />}
          </aside>
        )}
      </div>
      {tables.length > 0 && !full && (week ? <WeekNumbers tables={tables} states={states} /> : <TodayNumbers ratings={ratings} lit={tables.length - count("none")} of={tables.length} />)}
    </>
  );
}

// Only the floor, for a screen on the counter: the browser's full screen, or the whole window where there is none.
function useFullScreen() {
  const [full, setFull] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!full) return undefined;
    const onChange = () => !document.fullscreenElement && setFull(false);
    const onKey = (event) => event.key === "Escape" && setFull(false);
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKey);
    };
  }, [full]);
  const change = (on) => {
    setFull(on);
    if (on) box.current?.requestFullscreen?.()?.catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  return [full, box, change];
}

const Stars = ({ score }) => {
  const n = Math.max(1, Math.round(score));
  return (
    <span className="tbl-stars" role="img" aria-label={`${n} of 5 stars`}>
      {"★".repeat(n)}
      <i>{"★".repeat(5 - n)}</i>
    </span>
  );
};

// One table, opened: who rated it just now and what they said. It stands beside its table, inside the floor.
function TableCard({ table, place, state, week, rules, now, onClose }) {
  const card = useRef(null);
  useLayoutEffect(() => {
    const place = () => {
      const el = card.current;
      const drawn = [...el.parentElement.querySelectorAll(".tb")].find((g) => g.dataset.id === table.id);
      const top = drawn?.querySelector(".p-top, .tt");
      if (!top) return;
      const z = pageZoom();
      const [t, h] = [top.getBoundingClientRect(), el.parentElement.getBoundingClientRect()];
      const edge = Math.max(t.right, drawn.querySelector(".tb-score")?.getBoundingClientRect().right || 0); // (its score can stand out)
      const [left, right, from, wide, high] = [t.left - h.left, edge - h.left, t.top - h.top, h.width, h.height].map((v) => v / z);
      const side = right + 16 + el.offsetWidth < wide - 8 ? right + 16 : left - el.offsetWidth - 16;
      el.style.left = `${Math.max(8, side)}px`;
      el.style.top = `${Math.max(8, Math.min(high - el.offsetHeight - 8, from - 30))}px`;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [table.id, state.n, state.mood]);

  const { group, last } = state;
  return (
    <div ref={card} className="tbl-card" role="dialog" aria-label={titleOf(table)}>
      <header>
        <div>
          <b dir="auto">{titleOf(table)}</b>
          <small>{[place, `${table.seats} seats`].filter(Boolean).join(", ")}</small>
        </div>
        <button type="button" className="tbl-round small" aria-label="Close" onClick={onClose}>
          <Icon name="close" size={14} />
        </button>
      </header>
      {state.avg > 0 && (
        <p className="tbl-big">
          <MoodFace mood={state.mood} size={30} />
          <strong>{formatAverage(state.avg)}</strong>
          <small>{week ? `${state.n} ${state.n === 1 ? "rating" : "ratings"} this week` : state.n === 1 ? "1 guest" : `average of ${state.n} guests`}</small>
        </p>
      )}
      {week && !state.avg && <p className="muted">No ratings this week.</p>}
      {!week && group && (
        <>
          <ul>
            {[...group].reverse().map((r) => (
              <li key={r.id}>
                <span>
                  <Stars score={r.score} />
                  <small>{ago(r.at, now)}</small>
                </span>
                {r.comment && <q dir="auto">{r.comment}</q>}
                {r.low.length > 0 && <em>{r.low.join(", ")} rated low</em>}
              </li>
            ))}
          </ul>
          <footer>{rules.stay ? "Stays until new guests rate" : `Neutral again in ${state.left} min`}</footer>
        </>
      )}
      {!week && !group && <p className="muted">{last ? `Last rated ${ago(state.at, now)}, average ${formatAverage(mean(last))}.` : "Not rated yet today."}</p>}
    </div>
  );
}

// the tables rated last, neutral again or not
function Latest({ tables, place, states, now, onOpen }) {
  const rows = tables
    .map((t) => ({ t, s: states.get(t.id) }))
    .filter(({ s }) => s && (s.group || s.last))
    .sort((a, b) => b.s.at - a.s.at)
    .slice(0, LATEST);
  if (!rows.length) return <p className="muted tbl-quiet">Ratings show here as soon as guests scan the code on their table.</p>;
  return (
    <ul className="tbl-feed">
      {rows.map(({ t, s }) => {
        const group = s.group || s.last;
        const said = [...group].reverse().find((r) => r.comment)?.comment;
        return (
          <li key={t.id} className={s.group ? "" : "old"}>
            <button type="button" onClick={() => onOpen(t.id)}>
              <MoodFace mood={s.mood} />
              <span>
                <b dir="auto">{titleOf(t)}</b>
                <small>
                  {[place(t), guests(group.length), ago(s.at, now)].filter(Boolean).join(" · ")}
                </small>
                {said && <q dir="auto">{said}</q>}
              </span>
              <strong>{formatAverage(mean(group))}</strong>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// every table by its week, the lowest first
function Ranking({ tables, states, onOpen }) {
  const rows = tables.map((t) => ({ t, s: states.get(t.id) || NEUTRAL })).sort((a, b) => (a.s.avg || 9) - (b.s.avg || 9));
  return (
    <ul className="tbl-rank">
      {rows.map(({ t, s }) => (
        <li key={t.id}>
          <button type="button" onClick={() => onOpen(t.id)}>
            <span dir="auto">{titleOf(t)}</span>
            <span className="tbl-track">{s.avg > 0 && <i className={s.mood} style={{ width: `${(s.avg / 5) * 100}%` }} />}</span>
            <b>{formatAverage(s.avg)}</b>
          </button>
        </li>
      ))}
    </ul>
  );
}

const Numbers = ({ cards }) => (
  <div className="kpis tbl-kpis">
    {cards.map(([label, value, foot, cls = ""]) => (
      <div key={label} className={`kpi ${cls}`.trim()}>
        <span>{label}</span>
        <b dir="auto">{value}</b>
        <small>{foot}</small>
      </div>
    ))}
  </div>
);

function TodayNumbers({ ratings, lit, of }) {
  const midnight = new Date().setHours(0, 0, 0, 0);
  const today = ratings.filter((r) => r.at >= midnight);
  const n = (mood) => today.filter((r) => moodOf(r.score) === mood).length;
  const unhappy = n("unhappy");
  return (
    <Numbers
      cards={[
        ["HAPPY GUESTS TODAY", n("happy"), `of ${today.length} who rated`],
        ["UNHAPPY GUESTS TODAY", unhappy, "2 stars or less", unhappy ? "alert" : ""],
        ["AVERAGE TODAY", today.length ? formatAverage(mean(today)) : "–", "of 5"],
        ["TABLES LIT NOW", lit, `of ${of}`],
      ]}
    />
  );
}

function WeekNumbers({ tables, states }) {
  const rows = tables.map((t) => ({ t, s: states.get(t.id) })).filter(({ s }) => s?.avg).sort((a, b) => b.s.avg - a.s.avg);
  const n = rows.reduce((sum, { s }) => sum + s.n, 0);
  const about = ({ s }) => `${formatAverage(s.avg)} from ${s.n} ${s.n === 1 ? "rating" : "ratings"}`;
  const [best, lowest] = [rows[0], rows[rows.length - 1]];
  return (
    <Numbers
      cards={[
        ["RATINGS THIS WEEK", n, "from tables"],
        ["AVERAGE THIS WEEK", n ? formatAverage(rows.reduce((sum, { s }) => sum + s.avg * s.n, 0) / n) : "–", "of 5"],
        ["BEST TABLE", best ? titleOf(best.t) : "–", best ? about(best) : "", "word"],
        ["LOWEST TABLE", rows.length > 1 ? titleOf(lowest.t) : "–", rows.length > 1 ? about(lowest) : "", "word"],
      ]}
    />
  );
}
