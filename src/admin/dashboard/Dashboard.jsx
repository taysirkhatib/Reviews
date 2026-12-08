import { useEffect, useMemo, useRef, useState } from "react";
import AppBar from "../../ui/AppBar";
import Card from "../../ui/Card";
import { DASHBOARD_LINES } from "../../config/settings";
import { averageScore } from "../../core/format";
import { signOut } from "../../core/auth";
import { REVIEWS_LIMIT, markContacted } from "../../core/reviews";
import LineArt from "../../effects/LineArt";
import { DASHBOARD_ART } from "../../effects/lines";
import useAdminTheme from "../shell/useAdminTheme";
import useBranches from "../shell/useBranches";
import useBranchChoice from "./hooks/useBranchChoice";
import useDelayed from "./hooks/useDelayed";
import useReviews from "./hooks/useReviews";
import usePreviousPeriod from "./hooks/usePreviousPeriod";
import useScrollState, { scrollToTop } from "./hooks/useScrollState";
import { compareText, isLow } from "./lib/stats";
import { DEFAULT_TIME, describeTime, timeRange, toIsoDay } from "./lib/timeFilter";
import { BranchLabel } from "./lib/branchLabel";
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


// OWNER DASHBOARD (accounts with the owner, admin or branch role).
// tab: the tab its address shows (overview, reviews, followup, calendar; src/core/routes.js); onTabChange(tab)
// opens another tab's address, so refresh and Back keep the tab.
// onOpenSettings: given for admins only; adds SETTINGS to the ⋯ menu.
// account: { email, role } of the person signed in (shown in the ⋯ menu).
// lockedBranchId: a branch account's branch. It sees only that branch (the database enforces it) and its
// name under the logo. Owners and admins of a company with several branches get a branch picker instead.
export default function Dashboard({ tab: view = "overview", onTabChange, onOpenSettings, account, lockedBranchId = null }) {
  const [time, setTime] = useState(DEFAULT_TIME);
  // filters Reviews opens with: { comment: "with" } from "See all comments", { metric, stars: "low" } from
  // "See Speed's low reviews"; null = none
  const [reviewsFilter, setReviewsFilter] = useState(null);
  const [notice, setNotice] = useState("");
  const [theme, toggleTheme] = useAdminTheme();
  const [tabRow, setTabRow] = useState(null); // when this scrolls away, the sticky bar slides in
  const [pastHead, farDown] = useScrollState(tabRow, BAR_HEIGHT);

  // Branches: a branch account is locked to its own; owners / admins pick one or "all".
  const { branches, loading: branchesLoading } = useBranches();
  const [picked, setPicked] = useBranchChoice();
  const locked = Boolean(lockedBranchId);
  const branchId = locked || picked === "all" ? null : picked;
  const multiBranch = !locked && branches.length > 1;
  const nameOf = useMemo(() => {
    const names = new Map(branches.map((b) => [b.id, b.name]));
    return (id) => names.get(id) || "–";
  }, [branches]);
  const branchLabel = multiBranch && !branchId ? nameOf : null;
  // which branch the numbers are for, in the PDF report (null with a single branch)
  const branchScope = locked ? nameOf(lockedBranchId) : branchId ? nameOf(branchId) : multiBranch ? "All branches" : null;

  // forget a remembered branch that is gone (or that this account can't see)
  useEffect(() => {
    if (!locked && !branchesLoading && picked !== "all" && !branches.some((b) => b.id === picked)) setPicked("all");
  }, [locked, branchesLoading, branches, picked, setPicked]);

  // The top time filter decides which reviews are shown, so every tab follows it. `day` moves on at midnight,
  // so "Today", "Last 7 days"… follow the date on a dashboard left open overnight.
  const [day, setDay] = useState(() => toIsoDay(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setDay(toIsoDay(new Date())), 30000);
    return () => clearInterval(timer);
  }, []);
  const range = useMemo(() => timeRange(time), [time, day]); // eslint-disable-line react-hooks/exhaustive-deps
  const { reviews, shownRange, firstLoad, refreshing, error, truncated, reload, setContacted } = useReviews(range, branchId);
  const previous = usePreviousPeriod(shownRange, branchId);
  const showSkeleton = useDelayed(firstLoad && !error);
  const showProgress = useDelayed(refreshing);

  // Each branch's reviews and average in the chosen time, for the branch picker. Worked out while every
  // branch is shown, and kept while one branch is picked (its list then holds that branch only).
  const statsMemory = useRef({ key: "", stats: new Map() });
  const branchStats = useMemo(() => {
    const key = JSON.stringify(time);
    if (!multiBranch) return new Map();
    if (branchId || firstLoad) return statsMemory.current.key === key ? statsMemory.current.stats : new Map();
    const stats = new Map([["all", { count: reviews.length, avg: averageScore(reviews) }]]);
    branches.forEach((b) => {
      const list = reviews.filter((r) => r.branch_id === b.id);
      stats.set(b.id, { count: list.length, avg: averageScore(list) });
    });
    statsMemory.current = { key, stats };
    return stats;
  }, [multiBranch, branchId, firstLoad, reviews, branches, time]);

  const comments = reviews.filter((r) => r.comment);
  const followUp = reviews.filter(isLow).sort(pendingFirst);
  const pending = followUp.filter((r) => !r.contacted).length;

  function changeTime(value) {
    setTime(value);
    setNotice("");
  }

  function changeBranch(value) {
    setPicked(value);
    setNotice("");
  }

  function changeView(value, { filter = null } = {}) {
    onTabChange(value);
    setReviewsFilter(filter);
    setNotice("");
  }

  // The tick shows at once and is saved in the background; it flips back if saving fails.
  async function handleToggleContacted(review, value) {
    setContacted(review.id, value);
    const { data, error: updateError } = await markContacted(review.id, value);
    if (updateError || !data || !data.length) {
      setContacted(review.id, !value);
      if (updateError) console.error("BLEND: couldn't save contacted", updateError);
      setNotice(
        updateError
          ? "Couldn't save the tick. Check the internet connection and try again."
          : "Couldn't save. Run the update-permission SQL in Supabase first."
      );
    }
  }

  // the fine arches in the card's top-right corner (DASHBOARD_LINES in src/config/settings.js)
  const cardClass = DASHBOARD_LINES ? "lined" : undefined;
  const lines = DASHBOARD_LINES && (
    <LineArt art={DASHBOARD_ART} className="on-dash" strength={theme === "light" ? 0.45 : 0.32} />
  );

  // Nothing could be loaded at all (no internet, Supabase down…).
  if (error && firstLoad) {
    return (
      <Card wide theme={theme} className={cardClass}>
        {lines}
        <AppBar />
        <div className="load-failed">
          <p className="msg">
            Couldn't load your reviews. Check the internet connection and try again.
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
  if (view === "calendar") body = <CalendarTab branchId={branchId} />; // loads its own month, ignores the time filter
  else if (firstLoad) body = showSkeleton ? <DashboardSkeleton view={view} /> : null;
  else if (reviews.length === 0) body = <p className="msg empty">No reviews in this period yet.</p>;
  else if (view === "reviews") {
    body = (
      <ReviewsTab
        key={JSON.stringify(reviewsFilter)}
        reviews={reviews}
        time={time}
        initialFilter={reviewsFilter}
        branchScope={branchScope}
      />
    );
  } else if (view === "followup") body = <FollowUpTab followUp={followUp} onToggle={handleToggleContacted} />;
  else {
    body = (
      <OverviewTab
        reviews={reviews}
        previous={previous}
        range={shownRange}
        compare={compareText(time, shownRange)}
        periodLabel={describeTime(time)}
        live={!shownRange.to}
        comments={comments}
        followUp={followUp}
        pending={pending}
        onToggle={handleToggleContacted}
        onOpenFollowUp={() => changeView("followup")}
        onOpenComments={() => changeView("reviews", { filter: { comment: "with" } })}
        onSeeLow={(key) => changeView("reviews", { filter: { metric: key, stars: "low" } })}
        compareBranches={branchLabel ? branches : null}
        onPickBranch={changeBranch}
      />
    );
  }

  // Used twice: in the header and in the slim sticky bar.
  const toolbar = (
    <Toolbar
      time={time}
      onTimeChange={changeTime}
      branches={multiBranch ? branches : null}
      branch={branchId || "all"}
      branchStats={branchStats}
      onBranchChange={changeBranch}
      account={account && { ...account, scope: locked ? nameOf(lockedBranchId) : "All branches" }}
      onOpenSettings={onOpenSettings}
      onSignOut={signOut}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  );
  const stale = refreshing && view !== "calendar";

  return (
    <Card wide theme={theme} className={cardClass}>
      {lines}
      {showProgress && view !== "calendar" && <div className="load-line" role="progressbar" aria-label="Loading" />}
      <div className="dash-top">
        <AppBar branch={locked ? (branchesLoading ? "" : nameOf(lockedBranchId)) : undefined} />
        {toolbar}
      </div>
      {notice && <p className="msg">{notice}</p>}
      {truncated && (
        <p className="msg">
          This period has more than {REVIEWS_LIMIT.toLocaleString()} reviews; only the newest are counted. Pick a shorter
          period for exact numbers.
        </p>
      )}
      {error && (
        <p className="msg load-error">
          Couldn't update the reviews. <button className="lnk" onClick={reload}>TRY AGAIN</button>
        </p>
      )}
      <div ref={setTabRow}>
        <Tabs view={view} onChange={changeView} pending={pending} />
      </div>
      <div className={stale ? "dash-body stale" : "dash-body"} aria-busy={stale}>
        <BranchLabel.Provider value={branchLabel}>{body}</BranchLabel.Provider>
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
