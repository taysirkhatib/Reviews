import { useCallback, useEffect, useState } from "react";
import AppBar from "../../ui/AppBar";
import Card from "../../ui/Card";
import Icon from "../../ui/Icon";
import { signOut } from "../../core/auth";
import { checkAdminFunction, listAccounts } from "../../core/accounts";
import { isMissingSetup } from "../../core/branches";
import Sidebar from "../shell/Sidebar";
import useAdminTheme from "../shell/useAdminTheme";
import useBranches from "../shell/useBranches";
import useSidebar from "../shell/useSidebar";
import { useToast } from "./components/Toast";
import AccountsSection from "./sections/AccountsSection";
import BranchesSection from "./sections/BranchesSection";
import ClearDataSection from "./sections/ClearDataSection";
import KeepDataSection from "./sections/KeepDataSection";
import EffectsSection from "./sections/EffectsSection";
import FeedbackPageSection from "./sections/FeedbackPageSection";
import ReviewsPageSection from "./sections/ReviewsPageSection";
import QuestionsSection from "./sections/QuestionsSection";
import useEffectDraft from "./lib/useEffectDraft";
import usePageDraft from "./lib/usePageDraft";
import useQuestionDraft from "./lib/useQuestionDraft";
import "../shell/admin.css";
import "./Settings.css";

const TABS = [
  ["branches", "store", "Branches"],
  ["accounts", "users", "Accounts"],
  ["questions", "chat", "Questions"],
  ["effects", "sparkle", "Effects"],
  ["reviews-page", "star", "Reviews page"],
  ["feedback-page", "comments", "Feedback page"],
  ["data", "database", "Data"],
];
const TAB_KEY = "settings_tab";
const savedTab = () => {
  try {
    return sessionStorage.getItem(TAB_KEY) || "branches";
  } catch {
    return "branches";
  }
};

// SETTINGS (admins only, see supabase/roles.sql): branches (links, QR codes, logins), accounts, the
// questions' wording, the rating page's falling effect, the reviews and feedback pages, and data.
// Shares the dashboard's full-page look, sidebar and light / dark theme. To add a section: a component in sections/,
// then a tab in TABS and a line in the body below.
// onOpenDashboard(tab): opens one of the dashboard's tabs (overview, reviews…), from the sidebar.
export default function SettingsPage({ email, onOpenDashboard }) {
  const [theme, toggleTheme] = useAdminTheme();
  const nav = useSidebar();
  const nextTheme = theme === "dark" ? "light" : "dark";
  const [tab, setTab] = useState(savedTab);
  const [toast, notify] = useToast();
  const branchState = useBranches();
  const questions = useQuestionDraft();
  const effect = useEffectDraft();
  const reviewsPage = usePageDraft("reviews");
  const feedbackPage = usePageDraft("feedback");
  // leaving Settings in the page itself (no browser warning for that): ask first if something isn't saved
  const leave = (go) => () => {
    const what = questions.dirty
      ? "question"
      : effect.dirty
        ? "effect"
        : reviewsPage.dirty
          ? "reviews page"
          : feedbackPage.dirty
            ? "feedback page"
            : "";
    if (what && !window.confirm(`Your ${what} changes aren't saved. Leave without saving?`)) return;
    go();
  };
  const [accounts, setAccounts] = useState({ list: [], loading: true, error: "", missing: false });
  // the server function that creates logins: "checking" | "ready" | "setup" (not set up yet) | "error"
  const [fn, setFn] = useState({ state: "checking", message: "" });

  const reloadAccounts = useCallback(async () => {
    const { data, error } = await listAccounts();
    const missing = Boolean(error) && isMissingSetup(error);
    setAccounts({ list: data || [], loading: false, error: error && !missing ? error.message : "", missing });
  }, []);

  useEffect(() => {
    reloadAccounts();
    checkAdminFunction().then(({ error }) =>
      setFn(!error ? { state: "ready", message: "" } : { state: error.setup ? "setup" : "error", message: error.message })
    );
  }, [reloadAccounts]);

  function openTab(id) {
    setTab(id);
    try {
      sessionStorage.setItem(TAB_KEY, id);
    } catch {
      /* storage blocked */
    }
  }

  const counts = {
    branches: branchState.loading || branchState.missing ? null : branchState.branches.length,
    accounts: accounts.loading || accounts.missing ? null : accounts.list.length,
    questions: questions.loading ? null : questions.draft.length,
  };

  return (
    <Card wide theme={theme} className={`dash-app ${nav.open ? "nav-open" : "nav-closed"}`}>
      <Sidebar
        view="settings"
        onChange={(key) => {
          nav.closeDrawer();
          leave(() => onOpenDashboard(key))();
        }}
        pending={0}
        open={nav.open}
        onToggle={nav.toggle}
        drawer={nav.drawer}
        onCloseDrawer={nav.closeDrawer}
        onOpenSettings={nav.closeDrawer}
        account={{ email, role: "admin", scope: "All branches" }}
        onSignOut={leave(signOut)}
      />
      <div className="dash-main set-page">
        <header className="dash-head">
          <button type="button" className="tbtn theme-btn dash-menu-btn" aria-label="Open menu" aria-expanded={nav.drawer} onClick={nav.openDrawer}>
            <Icon name="menu" size={18} />
          </button>
          <div className="dash-head-brand">
            <AppBar />
          </div>
          <div className="dash-title">
            <h1>Settings</h1>
            <p className="set-who">
              Signed in as <b>{email}</b>
              <span className="role-badge">
                <Icon name="shield" size={12} />
                ADMIN
              </span>
            </p>
          </div>
          <div className="tools">
            <button
              className="tbtn theme-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${nextTheme} mode`}
              title={`Switch to ${nextTheme} mode`}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
            </button>
          </div>
        </header>

        <nav className="set-tabs" role="tablist" aria-label="Settings sections">
          {TABS.map(([id, icon, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls="set-panel"
              className={tab === id ? "set-tab active" : "set-tab"}
              onClick={() => openTab(id)}
            >
              <Icon name={icon} size={16} />
              {label}
              {counts[id] != null && <span className="set-tab-count">{counts[id]}</span>}
            </button>
          ))}
        </nav>

        <div className="set-panel" id="set-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab}>
          {tab === "branches" && (
            <BranchesSection
              branchState={branchState}
              accounts={accounts}
              fn={fn}
              notify={notify}
              onAccountsChanged={reloadAccounts}
            />
          )}
          {tab === "accounts" && (
            <AccountsSection
              accounts={accounts}
              branches={branchState.branches}
              fn={fn}
              selfEmail={email}
              notify={notify}
              onAccountsChanged={reloadAccounts}
            />
          )}
          {tab === "questions" && <QuestionsSection questions={questions} notify={notify} />}
          {tab === "effects" && <EffectsSection effect={effect} notify={notify} />}
          {tab === "reviews-page" && (
            <ReviewsPageSection page={reviewsPage} branches={branchState.branches} notify={notify} />
          )}
          {tab === "feedback-page" && (
            <FeedbackPageSection page={feedbackPage} branches={branchState.branches} notify={notify} />
          )}
          {tab === "data" && (
            <div className="set-narrow">
              <KeepDataSection branches={branchState.branches} notify={notify} />
              <ClearDataSection branches={branchState.branches} />
            </div>
          )}
        </div>
      </div>
      {toast}
    </Card>
  );
}
