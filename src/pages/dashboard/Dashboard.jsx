import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AppBar from "../../shared/components/AppBar";
import Card from "../../shared/components/Card";
import { LOW_RATING_MAX } from "../../config/settings";
import { QUESTIONS } from "../../config/questions";
import { getReviews, markContacted, onNewReview, signOut } from "../../shared/lib/api";
import useDashboardTheme from "./hooks/useDashboardTheme";
import { DEFAULT_TIME, timeRange } from "./lib/timeFilter";
import CalendarTab from "./tabs/calendar/CalendarTab";
import ClearDataPanel from "./components/ClearDataPanel";
import FollowUpTab from "./tabs/followup/FollowUpTab";
import OverviewTab from "./tabs/overview/OverviewTab";
import ReviewsTab from "./tabs/reviews/ReviewsTab";
import Tabs from "./components/Tabs";
import Toolbar from "./components/Toolbar";
import "./Dashboard.css";

const REFRESH_MS = 60000; // background re-check, in case Supabase Realtime isn't switched on

// Not-yet-contacted customers first, newest first within each group.
const pendingFirst = (a, b) =>
  Number(Boolean(a.contacted)) - Number(Boolean(b.contacted)) ||
  new Date(b.created_at) - new Date(a.created_at);

// Follow up when any question got a low rating.
// Older reviews without question ratings fall back to "left a phone number".
const needsFollowUp = (review) => {
  const ratings = QUESTIONS.map((q) => review[q.key]).filter(Boolean);
  return ratings.length ? ratings.some((r) => r <= LOW_RATING_MAX) : Boolean(review.contact_phone);
};

// OWNER DASHBOARD (only rendered for a signed-in owner).
export default function Dashboard() {
  const [time, setTime] = useState(DEFAULT_TIME);
  const [view, setView] = useState("overview");
  const [commentsOnly, setCommentsOnly] = useState(false); // Reviews opened from "SEE ALL" comments
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showClear, setShowClear] = useState(false);
  const [theme, toggleTheme] = useDashboardTheme();

  // The top time filter decides which reviews are loaded, so every tab follows it.
  const range = useMemo(() => timeRange(time), [time]);

  // silent = a background update: no "Loading…", and a failed check keeps the reviews already shown.
  const request = useRef(0);
  const load = useCallback(
    async (silent = false) => {
      const id = ++request.current;
      if (!silent) setLoading(true);
      const { data, error: loadError } = await getReviews(range.from?.toISOString(), range.to?.toISOString());
      if (id !== request.current) return; // the time filter changed meanwhile
      if (!loadError) setReviews(data || []);
      if (!silent || !loadError) setError(loadError ? loadError.message : "");
      setLoading(false);
    },
    [range]
  );

  useEffect(() => {
    load();
  }, [load]);

  // Live: add each new review the moment it is saved, and re-check every minute as a backup.
  useEffect(() => {
    const timer = setInterval(() => load(true), REFRESH_MS);
    const stopListening = onNewReview((review) => {
      const created = new Date(review.created_at);
      if ((range.from && created < range.from) || (range.to && created >= range.to)) return;
      setReviews((prev) => (prev.some((r) => r.id === review.id) ? prev : [review, ...prev]));
    });
    return () => {
      clearInterval(timer);
      stopListening();
    };
  }, [load, range]);

  const comments = reviews.filter((r) => r.comment);
  const followUp = reviews.filter(needsFollowUp).sort(pendingFirst);
  const pending = followUp.filter((r) => !r.contacted).length;

  function changeTime(value) {
    setTime(value);
    setNotice("");
  }

  function changeView(value, { withComments = false } = {}) {
    setView(value);
    setCommentsOnly(withComments);
    setNotice("");
  }

  async function handleToggleContacted(review, value) {
    const { data, error: updateError } = await markContacted(review.id, value);
    if (updateError || !data || !data.length) {
      setNotice(updateError ? updateError.message : "Couldn't save. Run the update-permission SQL in Supabase first.");
      return;
    }
    setReviews((prev) => prev.map((r) => (r.id === review.id ? { ...r, contacted: value } : r)));
  }

  function handleDeleted(message) {
    setShowClear(false);
    setNotice(message);
    load();
  }

  if (error) {
    return (
      <Card wide theme={theme}>
        <AppBar />
        <p className="msg">
          Signed in, but couldn't load reviews:
          <br />
          {error}
        </p>
        <button className="lnk" onClick={signOut}>SIGN OUT</button>
      </Card>
    );
  }

  let body;
  if (view === "calendar") body = <CalendarTab />; // loads its own month, ignores the time filter
  else if (loading) body = <p className="msg empty">Loading…</p>;
  else if (reviews.length === 0) body = <p className="msg empty">No reviews in this period yet.</p>;
  else if (view === "reviews") {
    body = <ReviewsTab key={String(commentsOnly)} reviews={reviews} time={time} commentsOnly={commentsOnly} />;
  } else if (view === "followup") body = <FollowUpTab followUp={followUp} onToggle={handleToggleContacted} />;
  else {
    body = (
      <OverviewTab
        reviews={reviews}
        range={range}
        comments={comments}
        pending={pending}
        followUpCount={followUp.length}
        onOpenFollowUp={() => changeView("followup")}
        onOpenComments={() => changeView("reviews", { withComments: true })}
      />
    );
  }

  return (
    <Card wide theme={theme}>
      <div className="dash-top">
        <AppBar />
        <Toolbar
          time={time}
          onTimeChange={changeTime}
          onClear={() => setShowClear((open) => !open)}
          onSignOut={signOut}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </div>
      {showClear && <ClearDataPanel onClose={() => setShowClear(false)} onDeleted={handleDeleted} />}
      {notice && <p className="msg">{notice}</p>}
      <Tabs view={view} onChange={changeView} pending={pending} />
      {body}
    </Card>
  );
}
