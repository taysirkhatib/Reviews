import { useCallback, useEffect, useMemo, useState } from "react";
import AppBar from "../../shared/components/AppBar";
import Card from "../../shared/components/Card";
import { LOW_RATING_MAX } from "../../config/settings";
import { QUESTIONS } from "../../config/questions";
import { getReviews, markContacted, signOut } from "../../shared/lib/api";
import useDashboardTheme from "./hooks/useDashboardTheme";
import { exportCsv } from "./lib/csv";
import { DEFAULT_TIME, timeRange } from "./lib/timeFilter";
import CalendarTab from "./tabs/calendar/CalendarTab";
import ClearDataPanel from "./components/ClearDataPanel";
import CommentsTab from "./tabs/comments/CommentsTab";
import FollowUpTab from "./tabs/followup/FollowUpTab";
import OverviewTab from "./tabs/overview/OverviewTab";
import QuestionsTab from "./tabs/questions/QuestionsTab";
import ReviewsTab from "./tabs/reviews/ReviewsTab";
import Tabs from "./components/Tabs";
import Toolbar from "./components/Toolbar";
import "./Dashboard.css";

const PAGE_SIZE = 25;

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
  const [shown, setShown] = useState(PAGE_SIZE);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showClear, setShowClear] = useState(false);
  const [theme, toggleTheme] = useDashboardTheme();

  // The top time filter decides which reviews are loaded, so every tab follows it.
  const range = useMemo(() => timeRange(time), [time]);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await getReviews(range.from?.toISOString(), range.to?.toISOString());
    setError(loadError ? loadError.message : "");
    setReviews(data || []);
    setLoading(false);
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  const comments = reviews.filter((r) => r.comment);
  const followUp = reviews.filter(needsFollowUp).sort(pendingFirst);
  const pending = followUp.filter((r) => !r.contacted).length;

  function changeTime(value) {
    setTime(value);
    setShown(PAGE_SIZE);
    setNotice("");
  }

  function changeView(value) {
    setView(value);
    setShown(PAGE_SIZE);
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
  else if (view === "reviews") body = <ReviewsTab reviews={reviews} time={time} />;
  else if (view === "questions") body = <QuestionsTab reviews={reviews} range={range} />;
  else if (view === "followup") body = <FollowUpTab followUp={followUp} onToggle={handleToggleContacted} />;
  else if (view === "comments") {
    body = <CommentsTab comments={comments} shown={shown} onShowMore={() => setShown((n) => n + PAGE_SIZE)} />;
  } else {
    body = (
      <OverviewTab
        reviews={reviews}
        range={range}
        comments={comments}
        pending={pending}
        followUpCount={followUp.length}
        onOpenFollowUp={() => changeView("followup")}
        onOpenComments={() => changeView("comments")}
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
          onRefresh={load}
          onExport={() => exportCsv(reviews)}
          onClear={() => setShowClear((open) => !open)}
          onSignOut={signOut}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </div>
      {showClear && <ClearDataPanel onClose={() => setShowClear(false)} onDeleted={handleDeleted} />}
      {notice && <p className="msg">{notice}</p>}
      <Tabs view={view} onChange={changeView} pending={pending} commentCount={comments.length} />
      {body}
    </Card>
  );
}
