import { useEffect, useMemo, useState } from "react";
import AppBar from "../ui/AppBar";
import { BRAND } from "../config/brand";
import LoveIcon from "./components/LoveIcon";
import { PAGES } from "../core/pages";
import { FEEDBACK_PAGE } from "../core/routes";
import { fetchReviewsSummary } from "./lib/publicReviews";
import { REVIEWS_PAGE } from "../errors/messages";
import "./ReviewsPage.css";

const LOVE_MS = 3200; // each "What guests love" item stays this long
const COUNT_MS = 1500; // the rating counts up this long

const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// The rating page and the feedback page. A link that came with ?branch= keeps it, so the rating or message
// still goes to that branch (the reviews themselves are the whole store's).
const ratePageLink = () => `${window.location.pathname}${window.location.search}`;
const feedbackLink = () => `${window.location.pathname}${window.location.search}${FEEDBACK_PAGE}`;

// "3 days ago", "last week"… for a comment's date.
const UNITS = [
  ["year", 31536e6],
  ["month", 2592e6],
  ["week", 6048e5],
  ["day", 864e5],
  ["hour", 36e5],
];
function ago(iso) {
  const diff = new Date(iso).getTime() - Date.now();
  const [unit, ms] = UNITS.find(([, size]) => Math.abs(diff) >= size) || ["hour", 36e5];
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(Math.round(diff / ms), unit);
}

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

// The comment split around the first word of "What guests love" it mentions, so that word can be highlighted.
function highlight(comment, words) {
  const lower = comment.toLowerCase();
  let best = null;
  for (const word of words) {
    const at = lower.indexOf(word);
    if (at >= 0 && (!best || at < best.at)) best = { at, length: word.length };
  }
  if (!best) return { before: comment, word: "", after: "" };
  return {
    before: comment.slice(0, best.at),
    word: comment.slice(best.at, best.at + best.length),
    after: comment.slice(best.at + best.length),
  };
}

// Counts from 0 up to 1 over COUNT_MS once `start` is true (eased), or jumps to 1 when motion is reduced.
function useCountUp(start) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!start) return undefined;
    if (reduceMotion()) {
      setProgress(1);
      return undefined;
    }
    const began = performance.now();
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - began) / COUNT_MS);
      setProgress(1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [start]);
  return progress;
}

const Star = ({ style }) => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={style}>
    <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
  </svg>
);

const OrderCup = () => (
  <svg width="14" height="14" viewBox="0 0 48 48" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
      <path d="M13 14h22l-2.6 26a3 3 0 0 1-3 2.7H18.6a3 3 0 0 1-3-2.7Z" />
      <path d="M14.3 24h19.4M15.1 32h17.8" />
      <path d="M11 8.5h26v6H11z" />
    </g>
  </svg>
);

// THE RATING BOX: the average (counting up), five stars, how many reviews and the 5★…1★ spread.
function RatingBox({ summary }) {
  const progress = useCountUp(true);
  const { count, average, stars } = summary;
  const shown = (Number(average) * progress).toFixed(1);
  return (
    <section className="pub-box pub-in" style={{ "--d": ".1s" }} aria-label="Rating">
      <div className="pub-score">
        <div className="pub-avg">{shown}</div>
        <div className="pub-stars" role="img" aria-label={`${Number(average).toFixed(1)} out of 5 stars`}>
          {[0, 1, 2, 3, 4].map((k) => (
            <Star key={k} style={{ animationDelay: `${1.6 + k * 0.16}s` }} />
          ))}
        </div>
        <div className="pub-count">
          <b>{Math.round(count * progress).toLocaleString("en-US")}</b> {count === 1 ? "review" : "reviews"}
        </div>
      </div>
      <div className="pub-bars">
        {[5, 4, 3, 2, 1].map((n, i) => {
          const percent = `${count ? Math.round((stars[n - 1] / count) * 100) : 0}%`;
          return (
            <div className="pub-bar" key={n}>
              <span className="pub-bar-n">{n}★</span>
              <div className="pub-bar-track">
                <div className="pub-bar-fill" style={{ width: percent, "--d": `${0.3 + i * 0.1}s`, "--g": `${1.5 + i * 0.25}s` }} />
              </div>
              <span className="pub-bar-p">{percent}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// WHAT GUESTS LOVE: the items from Settings that guests mention, one at a time in a turning stamp.
// badge: launch mode (Settings): every item shows with this line instead of a mention count.
function Loves({ items, badge }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (items.length < 2) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % items.length), LOVE_MS);
    return () => clearInterval(timer);
  }, [items.length]);
  const item = items[index % items.length];
  return (
    <section className="pub-loves" aria-labelledby="pub-loves-title">
      <h2 id="pub-loves-title" className="pub-label">
        WHAT GUESTS LOVE
      </h2>
      <div className="pub-love">
        <div className="pub-stamp">
          <svg className="pub-ring" width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
            <defs>
              <path id="pub-ring-path" d="M46 46m-36 0a36 36 0 1 1 72 0a36 36 0 1 1-72 0" />
            </defs>
            <circle cx="46" cy="46" r="44" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="46" cy="46" r="29" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
            <text fill="currentColor" fontFamily="var(--font-brand)" fontSize="9" letterSpacing="3">
              {badge ? (
                // any wording fills the ring exactly once (its length is 2π × 36, less a hair)
                <textPath href="#pub-ring-path" textLength="224" lengthAdjust={badge.length > 16 ? "spacingAndGlyphs" : "spacing"}>
                  {`${badge} · ${badge} ·`}
                </textPath>
              ) : (
                <textPath href="#pub-ring-path">MOST MENTIONED · MOST MENTIONED ·</textPath>
              )}
            </text>
          </svg>
          <span className="pub-stamp-in">
            <LoveIcon key={index} name={item.icon} className="pub-love-icon" />
          </span>
        </div>
        <div className="pub-love-text" aria-live="polite" key={index}>
          <b>{item.label}</b>
          <span className="pub-mentions">
            {badge || `${item.count.toLocaleString("en-US")} ${item.count === 1 ? "MENTION" : "MENTIONS"}`}
          </span>
          {item.quote && <span className="pub-quote">“{item.quote}”</span>}
        </div>
      </div>
    </section>
  );
}

function CommentCard({ comment, hidden }) {
  return (
    <article className="pub-card" aria-hidden={hidden || undefined}>
      <div className="pub-card-head">
        <span className="pub-avatar">
          <span>{comment.initials}</span>
        </span>
        <div className="pub-who">
          <b>{comment.name}</b>
          <span>{comment.when}</span>
        </div>
        <span className="pub-card-stars" aria-label={`${comment.stars} out of 5 stars`}>
          {"★★★★★".slice(0, comment.stars)}
          {"☆☆☆☆☆".slice(comment.stars)}
        </span>
      </div>
      <p dir="auto">
        {comment.parts.before}
        {comment.parts.word && <span className="pub-key">{comment.parts.word}</span>}
        {comment.parts.after}
      </p>
      {comment.order && (
        <span className="pub-order" dir="auto">
          <OrderCup />
          {comment.order}
        </span>
      )}
    </article>
  );
}

// TOP COMMENTS: the comments picked in Settings. Three or more slide past in one or two rows (hold to pause);
// fewer simply stand under each other.
function Comments({ list }) {
  const moving = list.length >= 3 && !reduceMotion();
  const rows = moving && list.length >= 6 ? [list.slice(0, Math.ceil(list.length / 2)), list.slice(Math.ceil(list.length / 2))] : [list];
  return (
    <section className="pub-comments" aria-labelledby="pub-comments-title">
      <div className="pub-comments-head">
        <h2 id="pub-comments-title">Top comments</h2>
        {moving && <span>hold to pause</span>}
      </div>
      {moving ? (
        <div className="pub-marquee">
          {rows.map((row, r) => {
            // repeat short rows so the strip is always wider than the screen, then twice for the loop
            const filled = row.length >= 4 ? row : [...row, ...row, ...row].slice(0, Math.max(4, row.length));
            return (
              <div className={r ? "pub-track back" : "pub-track"} key={r} style={{ "--s": `${filled.length * 11}s` }}>
                {[...filled, ...filled].map((comment, i) => (
                  <CommentCard key={`${comment.id}-${i}`} comment={comment} hidden={i >= row.length} />
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="pub-still">
          {list.map((comment) => (
            <CommentCard key={comment.id} comment={comment} />
          ))}
        </div>
      )}
    </section>
  );
}

// THE REVIEWS PAGE (/#/reviews): one page for the whole store, every branch together (a ?branch= in the link
// changes nothing here): the rating, what guests love, the comments the team picked, and the way to rate or
// send a suggestion / complaint. Its words and parts are set in Settings >
// Reviews page (src/core/pages.js); the numbers come from the database (fetchReviewsSummary).
export default function ReviewsPage() {
  const page = PAGES.reviews;
  const [state, setState] = useState({ status: page.enabled ? "loading" : "off", data: null });

  useEffect(() => {
    if (!page.enabled) return undefined; // switched off in Settings: no numbers to fetch
    let alive = true;
    fetchReviewsSummary().then(({ data, error }) => {
      if (!alive) return;
      if (error || !data) setState({ status: "error", data: null });
      else if (data.enabled === false) setState({ status: "off", data: null });
      else setState({ status: "ready", data });
    });
    return () => {
      alive = false;
    };
  }, [page.enabled]);

  // the browser tab: "Blend Drive-Thru Coffee | What our guests say" (back to the usual title on leaving)
  useEffect(() => {
    const before = document.title;
    document.title = `${BRAND.title.split(" | ")[0]} | ${page.heading}`;
    return () => {
      document.title = before;
    };
  }, [page.heading]);

  const { status, data } = state;
  const loves = useMemo(() => {
    if (!data || !page.showLoves) return [];
    if (page.lovesLaunch) return page.loves;
    return page.loves.map((love, i) => ({ ...love, count: Number(data.loves?.[i]) || 0 })).filter((love) => love.count > 0);
  }, [data, page]);
  const comments = useMemo(() => {
    if (!data || !page.showComments) return [];
    const names = new Map(page.featured.map((f) => [f.id, f.name]));
    const words = page.loves.flatMap((love) => love.words);
    return (data.comments || [])
      .filter((c) => typeof c.comment === "string" && c.comment.trim())
      .map((c) => {
        const name = names.get(c.id) || "Guest";
        return {
          id: c.id,
          name,
          initials: initials(name) || "G",
          when: ago(c.created_at),
          stars: Math.min(5, Math.max(1, Number(c.stars) || 5)),
          order: c.order || "",
          parts: highlight(c.comment.trim(), words),
        };
      });
  }, [data, page]);

  let body;
  if (status === "loading") {
    body = <div className="pub-box pub-skeleton" aria-label="Loading" />;
  } else if (status === "off" || status === "error") {
    body = <p className="pub-note">{status === "off" ? "This page isn't available right now." : REVIEWS_PAGE.loadFailed}</p>;
  } else {
    body = (
      <>
        {data.count > 0 ? (
          <RatingBox summary={data} />
        ) : (
          <p className="pub-note">No reviews yet. Be the first to rate your visit!</p>
        )}
        {loves.length > 0 && <Loves items={loves} badge={page.lovesLaunch ? page.lovesBadge : ""} />}
        {comments.length > 0 && <Comments list={comments} />}
      </>
    );
  }

  return (
    <main className="pub">
      <header className="pub-head pub-in">
        <AppBar />
        <h1 className="pub-title">{page.heading}</h1>
      </header>
      {body}
      <section className="pub-cta">
        <div className="pub-cta-title">{page.ctaTitle}</div>
        <p>{page.ctaText}</p>
        <a className="pub-cta-btn" href={ratePageLink()}>
          {page.ctaButton}
        </a>
      </section>
      {page.showFeedbackLink && PAGES.feedback.enabled && (
        <a className="pub-fb-link" href={feedbackLink()}>
          <span className="pub-fb-ask">Have a suggestion or complaint?</span>
          <span className="pub-fb-go">Tell us here</span>
          <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h13M13 7l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      )}
    </main>
  );
}
