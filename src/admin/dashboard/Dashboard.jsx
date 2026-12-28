import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import AppBar from "../../ui/AppBar";
import Card from "../../ui/Card";
import Icon from "../../ui/Icon";
import { signOut } from "../../core/auth";
import { markContacted } from "../../core/reviews";
import useAdminTheme from "../shell/useAdminTheme";
import useBranches from "../shell/useBranches";
import useBranchChoice from "./hooks/useBranchChoice";
import useDelayed from "./hooks/useDelayed";
import useDashboardStats from "./hooks/useDashboardStats";
import useTablesSetting from "./hooks/useTablesSetting";
import useScrollState from "./hooks/useScrollState";
import useSidebar from "../shell/useSidebar";
import { compareText } from "./lib/stats";
import { avgOf, branchGroup } from "./lib/summary";
import { refreshAll } from "./lib/queryCache";
import { patchContacted } from "./lib/listQueries";
import { DEFAULT_TIME, describeTime, timeRange, toIsoDay } from "./lib/timeFilter";
import { BranchLabel } from "./lib/branchLabel";
import CalendarTab from "./tabs/calendar/CalendarTab";
import BackToTop from "./components/BackToTop";
import DashboardSkeleton from "./components/Skeleton";
import FollowUpTab, { prefetchFollowUp } from "./tabs/followup/FollowUpTab";
import CustomersTab from "./tabs/customers/CustomersTab";
import OverviewTab from "./tabs/overview/OverviewTab";
import ReviewsTab, { prefetchReviews } from "./tabs/reviews/ReviewsTab";
import BranchesTab from "./tabs/branches/BranchesTab";
import AiReportsTab from "./tabs/ai/AiReportsTab";
import Sidebar, { tabsFor } from "../shell/Sidebar";
import NoAccess from "../login/NoAccess";
import Toolbar from "./components/Toolbar";
import { DASHBOARD as DASHBOARD_ERRORS } from "../../errors";
import "../shell/admin.css";
import "./Dashboard.css";

// (its drawings are a big file, only for the shops that have Tables)
const TablesTab = lazy(() => import("./tabs/tables/TablesTab"));

// OWNER DASHBOARD (owners, managers of a branch, and custom logins: only the tabs of their pages).
// tab: the tab its address shows (overview, tables, reviews, followup, calendar, customers, branches, ai; src/core/routes.js); onTabChange(tab)
// opens another tab's address, so refresh and Back keep the tab.
// The page fills the screen: the sidebar (../shell/Sidebar.jsx, always in place) on the left, and on the right a
// header (page title, period · branch, light / dark, branch picker, time filter) over the tab.
// onOpenSettings: given to who may open Settings; adds SETTINGS to the sidebar.
// account: { username, role, title, pages } of the person signed in (shown at the bottom of the sidebar).
// lockedBranchId: the branch of a manager, or of a custom login that has one. They see only that branch (the database enforces it) and its
// name under the page title. Owners of a shop with several branches get a branch picker instead.
export default function Dashboard({ tab = "overview", onTabChange, onOpenSettings, account, lockedBranchId = null }) {
  const tables = useTablesSetting(); // (before tabsFor: it decides whether TABLES is in the menu)
  const tabs = tabsFor(account);
  const has = (key) => tabs.some(([k]) => k === key);
  const waiting = tab === "tables" && !tables.known; // whether the shop has Tables isn't known yet
  const view = waiting || has(tab) ? tab : tabs[0]?.[0]; // a tab this account doesn't get shows its first one
  const [time, setTime] = useState(DEFAULT_TIME);
  // filters Reviews opens with: { comment: "with" } from "See all comments", { metric, stars: "low" } from
  // "See Speed's low reviews"; null = none
  const [reviewsFilter, setReviewsFilter] = useState(null);
  const [notice, setNotice] = useState("");
  const [theme, toggleTheme] = useAdminTheme();
  const [head, setHead] = useState(null);
  const [, farDown] = useScrollState(head, 0); // farDown: the page is a screen down (shows "↑ top")
  const nav = useSidebar();
  // Tables: the place for its buttons in the header, and its question before leaving with a floor that isn't saved
  const [tableTools, setTableTools] = useState(null);
  const guard = useRef(null);
  const leave = (go) => (...to) => !guard.current?.() && go(...to);

  // Branches: a manager is locked to their own; owners pick one or "all".
  const { branches, loading: branchesLoading } = useBranches();
  const [picked, setPicked] = useBranchChoice();
  const locked = Boolean(lockedBranchId);
  const branchId = locked || picked === "all" ? null : picked;
  // what the data is asked for: a branch account's own branch by name too (the database's rules keep it to that
  // branch anyway; naming it lets the database go straight to that branch's reviews)
  const dataBranch = branchId || lockedBranchId;
  const multiBranch = !locked && branches.length > 1;
  const nameOf = useMemo(() => {
    const names = new Map(branches.map((b) => [b.id, b.name]));
    return (id) => names.get(id) || "–";
  }, [branches]);
  const branchLabel = multiBranch && !branchId ? nameOf : null;
  // Tables shows one floor: the picked branch's, else the main one's
  const tableBranch = branches.find((b) => b.id === dataBranch) || branches[0] || null;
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

  // WHAT LOADS. Overview, Branches, the branch picker and the sidebar's count use the totals the database adds
  // up (useDashboardStats: small, quick however many reviews there are). Every other tab asks the database for
  // what it shows itself, a page at a time (Reviews, Follow-up, Customers, Calendar): nothing downloads every
  // review. Once Overview is on screen, the first page of Reviews and of Follow-up is warmed up in the
  // background (small), so those open at once. Needs supabase/dashboard.sql (dash.missing until it has run).
  const listView = view === "reviews" || view === "followup";
  const dash = useDashboardStats(range, dataBranch, ["overview", "reviews", "followup", "branches"].some(has));
  const { stats, previous: previousStats, shownRange, firstLoad, refreshing, error, reload } = dash;
  const showSkeleton = useDelayed(firstLoad && !error);
  useEffect(() => {
    if (firstLoad || dash.missing) return undefined;
    const warm = () => {
      if (has("reviews")) prefetchReviews(range, dataBranch);
      if (has("followup")) prefetchFollowUp(range, dataBranch);
    };
    const idle = window.requestIdleCallback ? window.requestIdleCallback(warm, { timeout: 2000 }) : setTimeout(warm, 600);
    return () => (window.cancelIdleCallback ? window.cancelIdleCallback(idle) : clearTimeout(idle));
  }, [firstLoad, dash.missing, range, dataBranch]); // eslint-disable-line react-hooks/exhaustive-deps
  const showProgress = useDelayed(refreshing);
  const slowRefresh = useDelayed(refreshing, 500); // a new time or branch taking a while: the skeleton shows

  // Each branch's reviews and average in the chosen time, for the branch picker. Taken while every branch is
  // shown, and kept while one branch is picked (its totals then hold that branch only).
  const statsUpToDate = dash.upToDate;
  const statsMemory = useRef({ key: "", stats: new Map() });
  const branchStats = useMemo(() => {
    const key = JSON.stringify(time);
    if (!multiBranch) return new Map();
    if (branchId || !stats || !statsUpToDate) return statsMemory.current.key === key ? statsMemory.current.stats : new Map();
    const picker = new Map([["all", { count: stats.all.n, avg: avgOf(stats.all) }]]);
    branches.forEach((b) => {
      const g = branchGroup(stats, b.id);
      picker.set(b.id, { count: g ? g.n : 0, avg: avgOf(g) });
    });
    statsMemory.current = { key, stats: picker };
    return picker;
  }, [multiBranch, branchId, stats, statsUpToDate, branches, time]);

  const pending = stats ? stats.all.pending : 0;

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

  // The tick shows at once everywhere (every kept list and count) and is saved in the background; it flips back
  // if saving fails. Once saved, what is on screen is counted again quietly.
  async function handleToggleContacted(review, value) {
    patchContacted(review, value);
    dash.adjust(review.id, value);
    const { data, error: updateError } = await markContacted(review.id, value);
    refreshAll();
    if (updateError || !data || !data.length) {
      patchContacted(review, !value);
      dash.adjust(review.id, !value);
      if (updateError) console.error("BLEND: couldn't save contacted", updateError);
      setNotice(
        updateError ? DASHBOARD_ERRORS.tickFailed : DASHBOARD_ERRORS.tickNotAllowed
      );
    }
  }

  if (!view) return <NoAccess username={account.username} />; // its only page is Tables, which is off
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
  if (view === "tables") {
    body = tableBranch && !waiting && (
      <Suspense fallback={null}>
        <TablesTab key={tableBranch.id} branch={tableBranch} design={tables.design} theme={theme} day={day} slot={tableTools} guard={guard} />
      </Suspense>
    );
  } else if (view === "calendar") body = <CalendarTab branchId={dataBranch} />; // loads its own month, ignores the time filter
  else if (view === "ai") body = branchesLoading ? null : <AiReportsTab branches={branches} lockedBranchId={lockedBranchId} />;
  else if (dash.missing) body = <p className="msg">{DASHBOARD_ERRORS.notReady}</p>;
  else if (view === "customers") body = <CustomersTab branchId={dataBranch} nameOf={nameOf} showBranch={multiBranch && !branchId} />; // all time, its own data
  else if (view === "branches" && !multiBranch && !branchesLoading) {
    body = <BranchesTab single />;
  } else if (view === "branches" && branchId) {
    body = <BranchesTab picked={nameOf(branchId)} onShowAll={() => changeBranch("all")} />;
  }
  else if (!listView && (firstLoad || !stats)) body = showSkeleton ? <DashboardSkeleton view={view} /> : null;
  else if (stats && dash.upToDate && stats.all.n === 0) body = <p className="msg empty">No reviews in this period yet.</p>;
  else if (view === "reviews") {
    body = (
      <ReviewsTab
        key={JSON.stringify(reviewsFilter)}
        range={range}
        branchId={dataBranch}
        time={time}
        initialFilter={reviewsFilter}
        branchScope={branchScope}
        previous={dash.upToDate ? previousStats : null}
        compare={compareText(time, range)}
      />
    );
  } else if (view === "followup") body = <FollowUpTab range={range} branchId={dataBranch} onToggle={handleToggleContacted} />;
  else if (view === "branches") {
    body = (
      <BranchesTab
        branches={branches}
        stats={stats}
        previous={previousStats}
        compare={compareText(time, shownRange)}
        onOpenBranch={(id) => {
          changeBranch(id);
          if (has("overview")) changeView("overview");
        }}
      />
    );
  }
  else {
    body = (
      <OverviewTab
        stats={stats}
        previous={previousStats}
        range={shownRange}
        compare={compareText(time, shownRange)}
        periodLabel={describeTime(time)}
        live={!shownRange.to}
        comments={dash.comments}
        waiting={dash.waiting}
        onToggle={handleToggleContacted}
        onOpenFollowUp={has("followup") ? () => changeView("followup") : undefined}
        onOpenComments={has("reviews") ? () => changeView("reviews", { filter: { comment: "with" } }) : undefined}
        onSeeLow={has("reviews") ? (key) => changeView("reviews", { filter: { metric: key, stars: "low" } }) : undefined}
      />
    );
  }

  const toolbar = (
    <Toolbar
      time={time}
      onTimeChange={changeTime}
      branches={multiBranch ? branches : null}
      branch={(view === "tables" && tableBranch?.id) || branchId || "all"}
      branchStats={branchStats}
      onBranchChange={leave(changeBranch)}
      theme={theme}
      onToggleTheme={toggleTheme}
      showTime={view !== "customers" && view !== "tables"}
      allBranches={view !== "tables"}
    />
  );
  const timeless = view === "calendar" || view === "ai" || view === "customers" || view === "tables"; // tabs the time filter doesn't apply to
  const ownData = timeless || listView; // tabs that load their own data (or none), and show their own loading
  const stale = refreshing && !ownData;
  // Past half a second the skeleton covers the old numbers (they are for the time picked before). The tab stays
  // underneath, hidden, so its search and filters are kept.
  const swap = stale && slowRefresh;

  const title = (tabs.find(([key]) => key === view) || (waiting ? ["", "", "Tables"] : tabs[0]))[2];
  // "Last 30 days · Hamra" (the calendar picks its own month and Customers keeps everyone, so only the branch there)
  const subtitle = [timeless ? "" : describeTime(time), branchesLoading && locked ? "" : view === "tables" ? (locked || multiBranch) && tableBranch?.name : branchScope]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card wide theme={theme} className={`dash-app ${nav.open ? "nav-open" : "nav-closed"}`}>
      {showProgress && !ownData && <div className="load-line" role="progressbar" aria-label="Loading" />}
      <Sidebar
        view={view}
        onChange={leave(changeView)}
        pending={pending}
        open={nav.open}
        onToggle={nav.toggle}
        drawer={nav.drawer}
        onCloseDrawer={nav.closeDrawer}
        onOpenSettings={onOpenSettings && leave(onOpenSettings)}
        account={{ ...account, scope: locked ? nameOf(lockedBranchId) : "All branches" }}
        onSignOut={leave(signOut)}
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
          {view === "tables" && <div className="tools tbl-tools" ref={setTableTools} />}
          {view !== "ai" && toolbar}
        </header>
        {notice && <p className="msg">{notice}</p>}
        {error && (
          <p className="msg load-error">
            {DASHBOARD_ERRORS.updateFailed} <button className="lnk" onClick={reload}>TRY AGAIN</button>
          </p>
        )}
        <div className={stale && !swap ? "dash-body stale" : "dash-body"} aria-busy={stale} role="tabpanel" aria-label={title}>
          {swap && <DashboardSkeleton view={view} />}
          <div style={{ display: swap ? "none" : "contents" }}>
            <BranchLabel.Provider value={branchLabel}>{body}</BranchLabel.Provider>
          </div>
        </div>
      </div>
      <BackToTop show={farDown} />
    </Card>
  );
}
