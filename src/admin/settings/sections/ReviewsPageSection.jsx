import { useEffect, useMemo, useState } from "react";
import Icon from "../../../ui/Icon";
import { REVIEWS_PAGE } from "../../../core/routes";
import { FEATURED_MAX, NAME_MAX, REVIEWS_PAGE_DEFAULTS, TEXT_MAX, commentNameFor } from "../../../core/pages";
import { QUESTIONS } from "../../../core/questions";
import { getReviews } from "../../../core/reviews";
import { fetchReviewsSummary } from "../../../customer/lib/publicReviews";
import { formatDate } from "../../../core/format";
import { TextField } from "../components/Fields";
import PageLinks from "../components/PageLinks";
import SaveBar from "../components/SaveBar";
import SubTabs, { SubPanel } from "../components/SubTabs";
import Switch from "../components/Switch";
import { DatabaseSetup } from "../components/SetupNotices";
import { SETTINGS } from "../../../errors";

const PICK_DAYS = 365; // the comments offered to pick from: this many days back
const stars = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(n);

// The numbers the badges show right now (the reviews page's own summary from the database), or null while
// loading / if it fails.
function useBadgeNumbers() {
  const [numbers, setNumbers] = useState(null);
  useEffect(() => {
    let alive = true;
    fetchReviewsSummary().then(({ data }) => {
      if (!alive || !data || data.enabled === false) return;
      const top = QUESTIONS.map((q) => ({ name: q.short, avg: Number(data.questions?.[q.key]) || 0 }))
        .filter((x) => x.avg > 0)
        .sort((x, y) => y.avg - x.avg)[0];
      setNumbers({ count: Number(data.count) || 0, fiveStar: Number(data.stars?.[4]) || 0, top, hasQuestions: Boolean(data.questions) });
    });
    return () => {
      alive = false;
    };
  }, []);
  return numbers;
}

// What each badge shows right now.
function BadgeNumbers({ numbers }) {
  if (!numbers) return <p className="set-empty">Loading the numbers…</p>;
  if (!numbers.count) return <p className="set-empty">No reviews yet: the badges show once the first rating comes in.</p>;
  return (
    <>
      <ul className="badge-now">
        <li>
          <b>{numbers.count.toLocaleString("en-US")}</b> reviews
        </li>
        <li>
          {numbers.top ? (
            <>
              <b>{numbers.top.avg.toFixed(1)}★</b> top rated: {numbers.top.name}
            </>
          ) : (
            "Top rated: not shown yet"
          )}
        </li>
        <li>{numbers.fiveStar ? <><b>{numbers.fiveStar.toLocaleString("en-US")}</b> five-star visits</> : "Five-star visits: none yet"}</li>
      </ul>
      {!numbers.hasQuestions && (
        <p className="set-empty">
          The top-rated badge needs the newer database set-up: run supabase/schema.sql again in the Supabase SQL Editor.
        </p>
      )}
    </>
  );
}

// The comments shown on the page: the picked ones (with the name to show), and recent 4–5★ comments to pick from.
// Nothing a customer wrote shows publicly until an admin picks it here.
function CommentPicker({ featured, onChange }) {
  const [recent, setRecent] = useState({ loading: true, error: "", rows: [] });
  const [query, setQuery] = useState("");

  useEffect(() => {
    let alive = true;
    const from = new Date(Date.now() - PICK_DAYS * 864e5).toISOString();
    getReviews(from, null).then(({ data, error }) => {
      if (!alive) return;
      if (error) return setRecent({ loading: false, error: error.message, rows: [] });
      const rows = (data || []).filter((r) => typeof r.comment === "string" && r.comment.trim() && r.overall >= 4);
      setRecent({ loading: false, error: "", rows });
    });
    return () => {
      alive = false;
    };
  }, []);

  const byId = useMemo(() => new Map(recent.rows.map((r) => [r.id, r])), [recent.rows]);
  const picked = new Set(featured.map((f) => f.id));
  const full = featured.length >= FEATURED_MAX;
  const q = query.trim().toLowerCase();
  const offered = recent.rows.filter((r) => !picked.has(r.id) && (!q || r.comment.toLowerCase().includes(q))).slice(0, 30);

  const update = (id, patch) => onChange(featured.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  const move = (index, step) => {
    const next = [...featured];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  };

  return (
    <div className="pick">
      <h4 className="pick-title">
        Shown on the page <b>{featured.length}</b> / {FEATURED_MAX}
      </h4>
      {featured.length === 0 ? (
        <p className="set-empty">None yet. Pick comments below: only picked comments are ever shown to customers.</p>
      ) : (
        <ol className="pick-list">
          {featured.map((f, index) => {
            const review = byId.get(f.id);
            return (
              <li key={f.id} className="pick-row on">
                <div className="pick-text">
                  {review ? (
                    <>
                      <span className="pick-meta">
                        <span className="pick-stars">{stars(review.overall)}</span> {formatDate(review.created_at)}
                      </span>
                      <p dir="auto">{review.comment}</p>
                    </>
                  ) : (
                    <p className="pick-old">{recent.loading ? "Loading…" : "A comment from more than a year ago (or deleted: it won't show)."}</p>
                  )}
                  <label className="pick-name">
                    <span>Name shown</span>
                    <input
                      value={f.name}
                      maxLength={NAME_MAX}
                      placeholder={commentNameFor(f.id)}
                      onChange={(e) => update(f.id, { name: e.target.value })}
                    />
                  </label>
                </div>
                <div className="pick-actions">
                  <button type="button" className="icon-btn" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
                    <Icon name="arrowUp" size={15} />
                  </button>
                  <button type="button" className="icon-btn" aria-label="Move down" disabled={index === featured.length - 1} onClick={() => move(index, 1)}>
                    <Icon name="arrowDown" size={15} />
                  </button>
                  <button type="button" className="icon-btn danger" aria-label="Stop showing" onClick={() => onChange(featured.filter((x) => x.id !== f.id))}>
                    <Icon name="close" size={15} />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <h4 className="pick-title">Recent 4–5★ comments</h4>
      <label className="pick-search">
        <Icon name="search" size={15} />
        <span className="sr-only">Search comments</span>
        <input type="search" placeholder="Search comments…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {recent.loading ? (
        <p className="set-empty">Loading comments…</p>
      ) : recent.error ? (
        <p className="set-result error">{SETTINGS.loadFailed("the comments", recent.error)}</p>
      ) : offered.length === 0 ? (
        <p className="set-empty">{q ? "No comment matches." : "No other 4–5★ comments in the last year."}</p>
      ) : (
        <ul className="pick-list scroll">
          {offered.map((review) => (
            <li key={review.id} className="pick-row">
              <div className="pick-text">
                <span className="pick-meta">
                  <span className="pick-stars">{stars(review.overall)}</span> {formatDate(review.created_at)}
                </span>
                <p dir="auto">{review.comment}</p>
              </div>
              <button
                type="button"
                className="tbtn with-icon"
                disabled={full}
                title={full ? `Up to ${FEATURED_MAX} comments` : "Show this comment on the reviews page"}
                onClick={() => onChange([...featured, { id: review.id, name: "" }])}
              >
                <Icon name="plus" size={14} />
                SHOW
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// SETTINGS > REVIEWS PAGE: the public reviews page (/#/reviews): its links, on / off, heading, the badges,
// the comments shown, and the way to rate / send feedback at the bottom.
export default function ReviewsPageSection({ page, notify }) {
  const { loading, error, missing, draft, setDraft } = page;
  const [part, setPart] = useState("page");
  const badgeNumbers = useBadgeNumbers();
  if (loading) return <div className="panel set-card sk-card" aria-label="Loading" />;
  if (error) return <p className="set-result error">{SETTINGS.loadFailed("the reviews page", error)}</p>;

  const text = (key, label, max = TEXT_MAX) => (
    <TextField
      label={label}
      value={draft[key]}
      maxLength={max}
      placeholder={REVIEWS_PAGE_DEFAULTS[key]}
      hint={draft[key].trim() ? undefined : "Empty: the original wording is used."}
      onChange={(event) => setDraft({ [key]: event.target.value })}
    />
  );

  return (
    <div className="set-narrow page-set">
      {missing && <DatabaseSetup />}

      <SubTabs
        id="rp"
        label="Reviews page parts"
        value={part}
        onChange={setPart}
        tabs={[
          ["page", "Page & links", "link"],
          ["badges", "Badges", "star", draft.showBadges ? undefined : "Off"],
          ["comments", "Top comments", "comments", draft.showComments ? draft.featured.length : "Off"],
        ]}
      />

      <SubPanel id="rp" value={part}>
        {part === "page" && (
          <>
            <section className="panel set-card page-card">
              <Switch
                checked={draft.enabled}
                onChange={(enabled) => setDraft({ enabled })}
                title="Show the reviews page"
                text={draft.enabled ? "Anyone with the link can see it." : "Off: the page says it isn't available and shows no numbers."}
              />
              <div className="page-fields">{text("heading", "Heading")}</div>
            </section>

            <PageLinks route={REVIEWS_PAGE} mainHint="Every branch together." caption="SCAN TO SEE OUR REVIEWS" name="reviews" />

            <section className="panel set-card page-card" aria-label="Bottom of the page">
              <h3 className="page-card-title">Bottom of the page</h3>
              <div className="page-fields">
                {text("ctaTitle", "Big line (script)")}
                {text("ctaText", "Line under it")}
                {text("ctaButton", "Button (opens the rating page)", 30)}
              </div>
              <Switch
                checked={draft.showFeedbackLink}
                onChange={(showFeedbackLink) => setDraft({ showFeedbackLink })}
                title="“Have a suggestion or complaint? Tell us here”"
                text="A link under the button to the feedback page (hidden while that page is off)."
              />
            </section>
          </>
        )}

        {part === "badges" && (
          <section className="panel set-card page-card" aria-label="Badges">
            <Switch
              checked={draft.showBadges}
              onChange={(showBadges) => setDraft({ showBadges })}
              title="Show “Earned by our guests”"
              text="Three badges from the real reviews: how many there are, the best-rated question and the five-star visits. Their numbers count up, then a light passes over them. A badge with nothing to show yet is left out."
            />
            <h4 className="pick-title">Right now</h4>
            <BadgeNumbers numbers={badgeNumbers} />
          </section>
        )}

        {part === "comments" && (
          <section className="panel set-card page-card" aria-label="Top comments">
            <Switch
              checked={draft.showComments}
              onChange={(showComments) => setDraft({ showComments })}
              title="Show top comments"
              text="The comments you pick slide past on the page, from any branch."
            />
            {draft.showComments && <CommentPicker featured={draft.featured} onChange={(featured) => setDraft({ featured })} />}
          </section>
        )}
      </SubPanel>

      <SaveBar draft={page} notify={notify} savedText="Reviews page saved. Customers see it the next time they open it." />
    </div>
  );
}
