import { useEffect, useMemo, useState } from "react";
import Icon from "../../../ui/Icon";
import LoveIcon from "../../../customer/components/LoveIcon";
import { REVIEWS_PAGE } from "../../../core/routes";
import {
  FEATURED_MAX,
  LOVES_MAX,
  LOVE_ICONS,
  LOVE_ICON_NAMES,
  NAME_MAX,
  REVIEWS_PAGE_DEFAULTS,
  TEXT_MAX,
  WORDS_MAX,
} from "../../../core/pages";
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
const wordsText = (words) => (Array.isArray(words) ? words.join(", ") : words || "");
const stars = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(n);

// How many real 4–5★ comments mention each saved "What guests love" item (the reviews page's own numbers),
// for knowing when to switch launch mode off. → [count…] or null while loading / if it fails.
function useRealMentions() {
  const [counts, setCounts] = useState(null);
  useEffect(() => {
    let alive = true;
    fetchReviewsSummary().then(({ data }) => alive && data && setCounts((data.loves || []).map((n) => Number(n) || 0)));
    return () => {
      alive = false;
    };
  }, []);
  return counts;
}

// One "What guests love" item: name, picture, the words that count as a mention, an optional quote.
// real: how many real comments mention it so far (saved items only), or null.
function LoveEditor({ love, index, real, onChange, onRemove }) {
  const set = (patch) => onChange({ ...love, ...patch });
  return (
    <article className="love-edit" aria-label={`Item ${index + 1}`}>
      <div className="love-edit-head">
        <span className="love-edit-pic" aria-hidden="true">
          <LoveIcon name={love.icon} size={34} />
        </span>
        <b>{love.label.trim() || `Item ${index + 1}`}</b>
        {real != null && (
          <span className="love-real" title="Real 4–5★ comments that mention it (as last saved)">
            {real} real {real === 1 ? "mention" : "mentions"}
          </span>
        )}
        <button type="button" className="lnk-btn danger" onClick={onRemove}>
          <Icon name="trash" size={14} />
          REMOVE
        </button>
      </div>
      <div className="page-fields">
        <TextField label="Name" value={love.label} maxLength={40} placeholder="e.g. Fast service" onChange={(e) => set({ label: e.target.value })} />
        <TextField
          label="Words that count as a mention"
          value={wordsText(love.words)}
          maxLength={WORDS_MAX * 32}
          placeholder="e.g. fast, quick, speed"
          hint={`Separated by commas, up to ${WORDS_MAX}. Each 4–5★ comment with one of them counts once.`}
          onChange={(e) => set({ words: e.target.value })}
        />
        <TextField
          label="Quote under it (optional)"
          value={love.quote}
          maxLength={TEXT_MAX}
          placeholder="e.g. Even at rush hour the line moved fast."
          onChange={(e) => set({ quote: e.target.value })}
        />
      </div>
      <div className="love-icons" role="radiogroup" aria-label="Picture">
        {LOVE_ICONS.map((icon) => (
          <button
            type="button"
            role="radio"
            aria-checked={love.icon === icon}
            key={icon}
            className={love.icon === icon ? "love-icon active" : "love-icon"}
            title={LOVE_ICON_NAMES[icon]}
            onClick={() => set({ icon })}
          >
            <LoveIcon name={icon} size={30} />
            <span>{LOVE_ICON_NAMES[icon]}</span>
          </button>
        ))}
      </div>
    </article>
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
                      placeholder="Guest"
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

// SETTINGS > REVIEWS PAGE: the public reviews page (/#/reviews): its links, on / off, heading, "What guests love",
// the comments shown, and the way to rate / send feedback at the bottom.
export default function ReviewsPageSection({ page, notify }) {
  const { loading, error, missing, draft, setDraft } = page;
  const [part, setPart] = useState("page");
  const realMentions = useRealMentions();
  if (loading) return <div className="panel set-card sk-card" aria-label="Loading" />;
  if (error) return <p className="set-result error">{SETTINGS.loadFailed("the reviews page", error)}</p>;

  const setLove = (index, love) => setDraft((d) => ({ loves: d.loves.map((l, i) => (i === index ? love : l)) }));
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
          ["loves", "What guests love", "heart", draft.showLoves ? draft.loves.length : "Off"],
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

        {part === "loves" && (
          <section className="panel set-card page-card" aria-label="What guests love">
            <Switch
              checked={draft.showLoves}
              onChange={(showLoves) => setDraft({ showLoves })}
              title="Show “What guests love”"
              text="Up to 4 things, one at a time in a turning stamp, with how many 4–5★ comments mention them. Things nobody mentions yet are left out."
            />
            {draft.showLoves && (
              <>
                <Switch
                  checked={draft.lovesLaunch}
                  onChange={(lovesLaunch) => setDraft({ lovesLaunch })}
                  title="Launch mode"
                  text={
                    draft.lovesLaunch
                      ? "On: every item shows with the line below instead of a number. Switch it off once real reviews come in, and the real mention counts show."
                      : "Off: each item shows how many real 4–5★ comments mention it (items nobody mentions yet are left out)."
                  }
                />
                {draft.lovesLaunch && (
                  <div className="page-fields">
                    <TextField
                      label="Line instead of the number"
                      value={draft.lovesBadge}
                      maxLength={24}
                      placeholder={REVIEWS_PAGE_DEFAULTS.lovesBadge}
                      hint={draft.lovesBadge.trim() ? undefined : "Empty: the original wording is used."}
                      onChange={(event) => setDraft({ lovesBadge: event.target.value })}
                    />
                  </div>
                )}
                {draft.loves.map((love, index) => (
                  <LoveEditor
                    key={index}
                    love={love}
                    index={index}
                    real={realMentions && index < realMentions.length ? realMentions[index] : null}
                    onChange={(value) => setLove(index, value)}
                    onRemove={() => setDraft((d) => ({ loves: d.loves.filter((_, i) => i !== index) }))}
                  />
                ))}
                <button
                  type="button"
                  className="tbtn with-icon"
                  disabled={draft.loves.length >= LOVES_MAX}
                  title={draft.loves.length >= LOVES_MAX ? `Up to ${LOVES_MAX}` : undefined}
                  onClick={() => setDraft((d) => ({ loves: [...d.loves, { label: "", icon: LOVE_ICONS[d.loves.length % LOVE_ICONS.length], words: [], quote: "" }] }))}
                >
                  <Icon name="plus" size={14} />
                  ADD ITEM
                </button>
              </>
            )}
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
