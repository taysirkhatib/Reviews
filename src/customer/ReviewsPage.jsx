import { useEffect, useMemo, useState } from "react";
import AppBar from "../ui/AppBar";
import { BRAND } from "../config/brand";
import Icon from "../ui/Icon";
import { PAGES, commentNameFor } from "../core/pages";
import { QUESTIONS } from "../core/questions";
import { FEEDBACK_PAGE } from "../core/routes";
import { fetchReviewsSummary } from "./lib/publicReviews";
import { REVIEWS_PAGE } from "../errors/messages";
import "./ReviewsPage.css";

const COUNT_MS = 1500; // the rating counts up this long
const BADGE_COUNT_MS = 3000; // the badges' numbers count up this long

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

// The picture in a comment's round profile: a head and shoulders in warm browns, the shoulders running off the
// bottom of the cream circle like a profile photo.
const Person = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="8.8" r="4.3" fill="#a47a4e" />
    <path d="M2.8 24c.3-5 4.2-8.6 9.2-8.6s8.9 3.6 9.2 8.6z" fill="#5a3f24" />
  </svg>
);

// The comment split around the first saved highlight word it mentions (Settings, the old "What guests love" lists), so that word can be highlighted.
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

// Counts from 0 up to 1 over `ms` once `start` is true and `wait` ms have passed (eased), or jumps to 1
// when motion is reduced.
function useCountUp(start, ms = COUNT_MS, wait = 0) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!start) return undefined;
    if (reduceMotion()) {
      setProgress(1);
      return undefined;
    }
    const began = performance.now() + wait;
    let frame;
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, now - began) / ms);
      setProgress(1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [start, ms, wait]);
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

// The badges' own pictures (thin gold lines, like src/ui/Icon.jsx): a speech bubble with a star, a coffee cup with a heart.
const BADGE_PICTURES = {
  reviews: (
    <>
      <path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z" />
      <path d="M12 7.8l1.1 2.2 2.4.35-1.75 1.7.4 2.4L12 13.3l-2.15 1.15.4-2.4-1.75-1.7 2.4-.35z" strokeWidth="1.2" />
    </>
  ),
  fiveStar: (
    <>
      <path d="M4.5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z" />
      <path d="M16.5 10.5h1.2a2.3 2.3 0 0 1 0 4.6h-1.5" />
      <path d="M10.5 15.2s-2.3-1.3-2.3-2.8a1.2 1.2 0 0 1 2.3-.5 1.2 1.2 0 0 1 2.3.5c0 1.5-2.3 2.8-2.3 2.8z" strokeWidth="1.2" />
      <path d="M8.5 3.5c-.6.9.6 1.6 0 2.5M12 3.5c-.6.9.6 1.6 0 2.5" />
    </>
  ),
};

const BadgePicture = ({ name }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {BADGE_PICTURES[name]}
  </svg>
);

// One badge: a gold ring drawn around its picture, its number counting up (then a shine passes over it every
// few seconds), and what it counts. value: the number it ends on; decimals: digits after the point.
function Badge({ index, picture, value, decimals = 0, suffix = "", label, spoken }) {
  const delay = 0.1 + index * 0.15; // the badges come in one after another
  const progress = useCountUp(true, BADGE_COUNT_MS, (delay + 0.2) * 1000);
  const shown = (value * progress).toFixed(decimals);
  return (
    <div className="pub-badge" style={{ "--d": `${delay}s` }}>
      <div className="pub-badge-in">
        <span className="pub-medal">
          <svg className="pub-medal-ring" width="50" height="50" viewBox="0 0 50 50" aria-hidden="true">
            <circle className="pub-medal-track" cx="25" cy="25" r="24" />
            <circle className="pub-medal-draw" cx="25" cy="25" r="24" transform="rotate(-90 25 25)" />
          </svg>
          <span className="pub-medal-shine" aria-hidden="true" />
          <span className="pub-medal-pic">{picture}</span>
        </span>
        <b className="pub-badge-num" aria-hidden="true">
          {Number(shown).toLocaleString("en-US", { minimumFractionDigits: decimals })}
          {suffix}
        </b>
        <span className="pub-badge-label" aria-hidden="true">
          {label}
        </span>
        <span className="pub-sr">{spoken}</span>
      </div>
    </div>
  );
}

// Always with a "+": 64 → "64+"; past 100 reviews the number is rounded down (never up), 1234 → "1,200+",
// so it always stays true.
function reviewsShown(count) {
  const step = count < 100 ? 1 : count < 1000 ? 10 : 100;
  return { value: Math.floor(count / step) * step, suffix: "+" };
}

// EARNED BY OUR GUESTS: up to three badges, all from the real reviews: how many there are, the best-rated
// question's average, and how many visits got five stars. A badge with nothing to show yet is left out.
function Earned({ summary }) {
  const { count, stars, questions } = summary;
  const fiveStar = Number(stars?.[4]) || 0;
  // the best-rated question that is still asked (questions: { key: average } from the database)
  const top = QUESTIONS.map((q) => ({ q, avg: Number(questions?.[q.key]) || 0 }))
    .filter((x) => x.avg > 0)
    .sort((x, y) => y.avg - x.avg)[0];
  const reviews = reviewsShown(count);

  const badges = [
    {
      key: "reviews",
      picture: <BadgePicture name="reviews" />,
      ...reviews,
      label: count === 1 ? "REVIEW" : "REVIEWS",
      spoken: `${reviews.value.toLocaleString("en-US")} or more ${count === 1 ? "review" : "reviews"}`,
    },
    top && {
      key: "top",
      picture: <Icon name={top.q.icon || "star"} size={22} />,
      value: Math.round(top.avg * 10) / 10,
      decimals: 1,
      suffix: "★",
      label: (
        <>
          TOP RATED
          <br />
          {top.q.short.toUpperCase()}
        </>
      ),
      spoken: `Top rated: ${top.q.short}, ${top.avg.toFixed(1)} out of 5 stars`,
    },
    fiveStar > 0 && {
      key: "five",
      picture: <BadgePicture name="fiveStar" />,
      value: fiveStar,
      label: fiveStar === 1 ? "FIVE-STAR VISIT" : "FIVE-STAR VISITS",
      spoken: `${fiveStar.toLocaleString("en-US")} five-star ${fiveStar === 1 ? "visit" : "visits"}`,
    },
  ].filter(Boolean);

  return (
    <section className="pub-earned" aria-labelledby="pub-earned-title">
      <h2 id="pub-earned-title" className="pub-label">
        EARNED BY OUR GUESTS
      </h2>
      <div className="pub-badges" style={{ "--n": badges.length }}>
        {badges.map(({ key, ...badge }, index) => (
          <Badge key={key} index={index} {...badge} />
        ))}
      </div>
    </section>
  );
}

function CommentCard({ comment, hidden }) {
  return (
    <article className="pub-card" aria-hidden={hidden || undefined}>
      <div className="pub-card-head">
        <span className="pub-avatar">
          <span>
            <Person />
          </span>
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

// TOP COMMENTS: the comments picked in Settings. Three or more slide past in one or two rows (holding one pauses them);
// fewer simply stand under each other.
function Comments({ list }) {
  const moving = list.length >= 3 && !reduceMotion();
  const rows = moving && list.length >= 6 ? [list.slice(0, Math.ceil(list.length / 2)), list.slice(Math.ceil(list.length / 2))] : [list];
  return (
    <section className="pub-comments" aria-labelledby="pub-comments-title">
      <div className="pub-comments-head">
        <h2 id="pub-comments-title">Top comments</h2>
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
// changes nothing here): the rating, the badges earned from the reviews, the comments the team picked, and the way to rate or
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
  const comments = useMemo(() => {
    if (!data || !page.showComments) return [];
    const names = new Map(page.featured.map((f) => [f.id, f.name]));
    const words = page.loves.flatMap((love) => love.words);
    return (data.comments || [])
      .filter((c) => typeof c.comment === "string" && c.comment.trim())
      .map((c) => {
        const name = names.get(c.id) || commentNameFor(c.id);
        return {
          id: c.id,
          name,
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
        {data.count > 0 && page.showBadges && <Earned summary={data} />}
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
