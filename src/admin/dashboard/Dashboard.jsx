import { useEffect, useMemo, useRef, useState } from "react";
import AppBar from "../../ui/AppBar";
import Card from "../../ui/Card";
import Icon from "../../ui/Icon";
import { averageScore } from "../../core/format";
import { signOut } from "../../core/auth";
import { REVIEWS_LIMIT, markContacted } from "../../core/reviews";
import useAdminTheme from "../shell/useAdminTheme";
import useBranches from "../shell/useBranches";
import useBranchChoice from "./hooks/useBranchChoice";
import useDelayed from "./hooks/useDelayed";
import useReviews from "./hooks/useReviews";
import usePreviousPeriod from "./hooks/usePreviousPeriod";
import useScrollState from "./hooks/useScrollState";
import useSidebar from "../shell/useSidebar";
import { compareText, isLow } from "./lib/stats";
import { DEFAULT_TIME, describeTime, timeRange, toIsoDay } from "./lib/timeFilter";
import { BranchLabel } from "./lib/branchLabel";
import CalendarTab from "./tabs/calendar/CalendarTab";
import BackToTop from "./components/BackToTop";
import DashboardSkeleton from "./components/Skeleton";
import FollowUpTab from "./tabs/followup/FollowUpTab";
import CustomersTab from "./tabs/customers/CustomersTab";
import { preloadContacts } from "./lib/contactsCache";
import OverviewTab from "./tabs/overview/OverviewTab";
import ReviewsTab from "./tabs/reviews/ReviewsTab";
import BranchesTab from "./tabs/branches/BranchesTab";
import AiReportsTab from "./tabs/ai/AiReportsTab";
import Sidebar, { tabsFor } from "../shell/Sidebar";
import Toolbar from "./components/Toolbar";
import { DASHBOARD as DASHBOARD_ERRORS } from "../../errors";
import "../shell/admin.css";
import "./Dashboard.css";

// Not-yet-contacted customers first, newest first within each group.
const pendingFirst = (a, b) =>
  Number(Boolean(a.contacted)) - Number(Boolean(b.contacted)) ||
  new Date(b.created_at) - new Date(a.created_at);


// OWNER DASHBOARD (accounts with the owner, admin or branch role).
// tab: the tab its address shows (overview, reviews, followup, calendar, customers, branches, ai; src/core/routes.js); onTabChange(tab)
// opens another tab's address, so refresh and Back keep the tab.
// The page fills the screen: the sidebar (../shell/Sidebar.jsx, always in place) on the left, and on the right a
// header (page title, period · branch, light / dark, branch picker, time filter) over the tab.
// onOpenSettings: given for admins only; adds SETTINGS to the sidebar.
// account: { email, role } of the person signed in (shown at the bottom of the sidebar).
// lockedBranchId: a branch account's branch. It sees only that branch (the database enforces it) and its
// name under the page title. Owners and admins of a company with several branches get a branch picker instead.
export default function Dashboard({ tab = "overview", onTabChange, onOpenSettings, account, lockedBranchId = null }) {
  const tabs = tabsFor(account?.role);
  const view = tabs.some(([key]) => key === tab) ? tab : "overview"; // a tab this account doesn't get shows Overview
  const [time, setTime] = useState(DEFAULT_TIME);
  // filters Reviews opens with: { comment: "with" } from "See all comments", { metric, stars: "low" } from
  // "See Speed's low reviews"; null = none
  const [reviewsFilter, setReviewsFilter] = useState(null);
  const [notice, setNotice] = useState("");
  const [theme, toggleTheme] = useAdminTheme();
  const [head, setHead] = useState(null);
  const [, farDown] = useScrollState(head, 0); // farDown: the page is a screen down (shows "↑ top")
  const nav = useSidebar();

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

  // Once the dashboard's own reviews are in, load the Customers tab's list in the background, so that tab
  // opens at once (owners and admins only: the accounts that have it).
  const hasCustomers = tabs.some(([key]) => key === "customers");
  useEffect(() => {
    if (hasCustomers && (!firstLoad || view === "customers")) preloadContacts(branchId);
  }, [hasCustomers, firstLoad, view, branchId]);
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
    nav.closeDrawer();
  }

  // The tick shows at once and is saved in the background; it flips back if saving fails.
  async function handleToggleContacted(review, value) {
    setContacted(review.id, value);
    const { data, error: updateError } = await markContacted(review.id, value);
    if (updateError || !data || !data.length) {
      setContacted(review.id, !value);
      if (updateError) console.error("BLEND: couldn't save contacted", updateError);
      setNotice(
        updateError ? DASHBOARD_ERRORS.tickFailed : DASHBOARD_ERRORS.tickNotAllowed
      );
    }
  }

  // Nothing could be loaded at all (no internet, Supabase down…).
  if (error && firstLoad) {
    return (
      <Card wide theme={theme}>
        <AppBar />
        <div className="load-failed">
          <p className="msg">
            {DASHBOARD_ERRORS.loadFailed}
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
  else if (view === "ai") body = <AiReportsTab branches={branches} role={account?.role} lockedBranchId={lockedBranchId} />;
  else if (view === "customers") body = <CustomersTab branchId={branchId} nameOf={nameOf} showBranch={multiBranch && !branchId} />; // all time, its own data
  else if (view === "branches" && !multiBranch && !branchesLoading) {
    body = <BranchesTab single />;
  } else if (view === "branches" && branchId) {
    body = <BranchesTab picked={nameOf(branchId)} onShowAll={() => changeBranch("all")} />;
  }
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
        previous={previous}
        compare={compareText(time, shownRange)}
      />
    );
  } else if (view === "followup") body = <FollowUpTab followUp={followUp} onToggle={handleToggleContacted} />;
  else if (view === "branches") {
    body = (
      <BranchesTab
        branches={branches}
        reviews={reviews}
        previous={previous}
        compare={compareText(time, shownRange)}
        onOpenBranch={(id) => {
          changeBranch(id);
          changeView("overview");
        }}
      />
    );
  }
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
      />
    );
  }

  const toolbar = (
    <Toolbar
      time={time}
      onTimeChange={changeTime}
      branches={multiBranch ? branches : null}
      branch={branchId || "all"}
      branchStats={branchStats}
      onBranchChange={changeBranch}
      theme={theme}
      onToggleTheme={toggleTheme}
      showTime={view !== "customers"}
    />
  );
  const ownData = view === "calendar" || view === "ai" || view === "customers"; // tabs that load their own data (or none)
  const stale = refreshing && !ownData;

  const title = (tabs.find(([key]) => key === view) || tabs[0])[2];
  // "Last 30 days · Hamra" (the calendar picks its own month and Customers keeps everyone, so only the branch there)
  const subtitle = [ownData ? "" : describeTime(time), branchesLoading && locked ? "" : branchScope]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card wide theme={theme} className={`dash-app ${nav.open ? "nav-open" : "nav-closed"}`}>
      {showProgress && !ownData && <div className="load-line" role="progressbar" aria-label="Loading" />}
      <Sidebar
        view={view}
        onChange={changeView}
        pending={pending}
        open={nav.open}
        onToggle={nav.toggle}
        drawer={nav.drawer}
        onCloseDrawer={nav.closeDrawer}
        onOpenSettings={onOpenSettings}
        account={account && { ...account, scope: locked ? nameOf(lockedBranchId) : "All branches" }}
        onSignOut={signOut}
      />
      <div className="dash-main">
        <header ref={setHead} className="dash-head">
          <button type="button" className="tbtn theme-btn dash-menu-btn" aria-label="Open menu" aria-expanded={nav.drawer} onClick={nav.openDrawer}>
            <Icon name="menu" size={18} />
          </button>
          <div className="dash-head-brand">
            <AppBar />
          </div>
          <div className="dash-title">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {view !== "ai" && toolbar}
        </header>
        {notice && <p className="msg">{notice}</p>}
        {truncated && (
          <p className="msg">
            This period has more than {REVIEWS_LIMIT.toLocaleString()} reviews; only the newest are counted. Pick a shorter
            period for exact numbers.
          </p>
        )}
        {error && (
          <p className="msg load-error">
            {DASHBOARD_ERRORS.updateFailed} <button className="lnk" onClick={reload}>TRY AGAIN</button>
          </p>
        )}
        <div className={stale ? "dash-body stale" : "dash-body"} aria-busy={stale} role="tabpanel" aria-label={title}>
          <BranchLabel.Provider value={branchLabel}>{body}</BranchLabel.Provider>
        </div>
      </div>
      <BackToTop show={farDown} />
    </Card>
  );
}
