import { useMemo, useState } from "react";
import AppBar from "../../ui/AppBar";
import Card from "../../ui/Card";
import { LOW_RATING_MAX } from "../../config/settings";
import { QUESTIONS } from "../../config/questions";
import { signOut } from "../../core/auth";
import { markContacted } from "../../core/reviews";
import useAdminTheme from "../shell/useAdminTheme";
import useDelayed from "./hooks/useDelayed";
import useReviews from "./hooks/useReviews";
import useScrollState, { scrollToTop } from "./hooks/useScrollState";
import { DEFAULT_TIME, timeRange } from "./lib/timeFilter";
import CalendarTab from "./tabs/calendar/CalendarTab";
import BackToTop from "./components/BackToTop";
import DashboardSkeleton from "./components/Skeleton";
import StickyBar, { BAR_HEIGHT } from "./components/StickyBar";
import FollowUpTab from "./tabs/followup/FollowUpTab";
import OverviewTab from "./tabs/overview/OverviewTab";
import ReviewsTab from "./tabs/reviews/ReviewsTab";
import Tabs from "./components/Tabs";
import Toolbar from "./components/Toolbar";
import "../shell/admin.css";
import "./Dashboard.css";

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

// OWNER DASHBOARD (for accounts with the owner or admin role).
// onOpenSettings: given for admins only; adds SETTINGS to the ⋯ menu.
export default function Dashboard({ onOpenSettings }) {
  const [time, setTime] = useState(DEFAULT_TIME);
  const [view, setView] = useState("overview");
  const [commentsOnly, setCommentsOnly] = useState(false); // Reviews opened from "SEE ALL" comments
  const [notice, setNotice] = useState("");
  const [theme, toggleTheme] = useAdminTheme();
  const [tabRow, setTabRow] = useState(null); // when this scrolls away, the sticky bar slides in
  const [pastHead, farDown] = useScrollState(tabRow, BAR_HEIGHT);

  // The top time filter decides which reviews are shown, so every tab follows it.
  const range = useMemo(() => timeRange(time), [time]);
  const { reviews, shownRange, firstLoad, refreshing, error, reload, setContacted } = useReviews(range);
  const showSkeleton = useDelayed(firstLoad && !error);
  const showProgress = useDelayed(refreshing);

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

  // The tick shows at once and is saved in the background; it flips back if saving fails.
  async function handleToggleContacted(review, value) {
    setContacted(review.id, value);
    const { data, error: updateError } = await markContacted(review.id, value);
    if (updateError || !data || !data.length) {
      setContacted(review.id, !value);
      setNotice(updateError ? updateError.message : "Couldn't save. Run the update-permission SQL in Supabase first.");
    }
  }

  // Nothing could be loaded at all (no internet, Supabase down…).
  if (error && firstLoad) {
    return (
      <Card wide theme={theme}>
        <AppBar />
        <div className="load-failed">
          <p className="msg">
            Couldn't load your reviews. Check the internet connection and try again.
            <br />
            <span className="muted">{error}</span>
          </p>
          <div className="tools">
            <button className="tbtn" onClick={reload}>TRY AGAIN</button>
            <button className="lnk" onClick={signOut}>SIGN OUT</button>
          </div>
        </div>
      </Card>
    );
  }

  let body;
  if (view === "calendar") body = <CalendarTab />; // loads its own month, ignores the time filter
  else if (firstLoad) body = showSkeleton ? <DashboardSkeleton view={view} /> : null;
  else if (reviews.length === 0) body = <p className="msg empty">No reviews in this period yet.</p>;
  else if (view === "reviews") {
    body = <ReviewsTab key={String(commentsOnly)} reviews={reviews} time={time} commentsOnly={commentsOnly} />;
  } else if (view === "followup") body = <FollowUpTab followUp={followUp} onToggle={handleToggleContacted} />;
  else {
    body = (
      <OverviewTab
        reviews={reviews}
        range={shownRange}
        comments={comments}
        pending={pending}
        followUpCount={followUp.length}
        onOpenFollowUp={() => changeView("followup")}
        onOpenComments={() => changeView("reviews", { withComments: true })}
      />
    );
  }

  // Used twice: in the header and in the slim sticky bar.
  const toolbar = (
    <Toolbar
      time={time}
      onTimeChange={changeTime}
      onOpenSettings={onOpenSettings}
      onSignOut={signOut}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  );
  const stale = refreshing && view !== "calendar";

  return (
    <Card wide theme={theme}>
      {showProgress && view !== "calendar" && <div className="load-line" role="progressbar" aria-label="Loading" />}
      <div className="dash-top">
        <AppBar />
        {toolbar}
      </div>
      {notice && <p className="msg">{notice}</p>}
      {error && (
        <p className="msg load-error">
          Couldn't update the reviews. <button className="lnk" onClick={reload}>TRY AGAIN</button>
        </p>
      )}
      <div ref={setTabRow}>
        <Tabs view={view} onChange={changeView} pending={pending} />
      </div>
      <div className={stale ? "dash-body stale" : "dash-body"} aria-busy={stale}>
        {body}
      </div>

      <StickyBar show={pastHead}>
        <AppBar />
        <Tabs
          view={view}
          pending={pending}
          onChange={(value) => {
            changeView(value);
            scrollToTop();
          }}
        />
        {toolbar}
      </StickyBar>
      <BackToTop show={farDown} />
    </Card>
  );
}
