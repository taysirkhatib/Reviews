import { useCallback, useEffect, useState } from "react";
import AppBar from "../../ui/AppBar";
import Card from "../../ui/Card";
import Icon from "../../ui/Icon";
import { signOut } from "../../core/auth";
import { SETTINGS_ROUTES, go } from "../../core/routes";
import { checkAdminFunction, listAccounts } from "../../core/accounts";
import { isMissingSetup } from "../../errors";
import Sidebar from "../shell/Sidebar";
import useAdminTheme from "../shell/useAdminTheme";
import useBranches from "../shell/useBranches";
import useSidebar from "../shell/useSidebar";
import { HeadSlot } from "./components/SectionHead";
import { useToast } from "./components/Toast";
import AccountsSection from "./sections/AccountsSection";
import BranchesSection from "./sections/BranchesSection";
import ClearDataSection from "./sections/ClearDataSection";
import KeepDataSection from "./sections/KeepDataSection";
import EffectsSection from "./sections/EffectsSection";
import AiReportsSection from "./sections/AiReportsSection";
import ReviewsPageSection from "./sections/ReviewsPageSection";
import QuestionsSection from "./sections/QuestionsSection";
import useEffectDraft from "./lib/useEffectDraft";
import usePageDraft from "./lib/usePageDraft";
import useQuestionDraft from "./lib/useQuestionDraft";
import "../shell/admin.css";
import "./Settings.css";

// The sections, in the menu's groups: [address key, menu label, page title, icon, line under the title].
const GROUPS = [
  ["STORE", [
    ["branches", "BRANCHES", "Branches", "store", "Each branch has its own rating links and QR codes, and its own logins that see only its dashboard."],
    ["accounts", "ACCOUNTS", "Accounts", "users", "Everyone who can sign in to the owner pages, and what they see."],
  ]],
  ["RATING PAGE", [
    ["questions", "QUESTIONS", "Questions", "chat", "How the rating page's questions and boxes read, in English and Arabic: wording, order, icon, required, the “What was wrong?” choices after a low rating, and the boxes under the questions (edit, delete, add)."],
    ["effects", "EFFECTS", "Effects", "sparkle", "Decorate the rating page on every branch: fine lines on the rating card, and pictures that fall for the season or the brand."],
  ]],
  ["CUSTOMER PAGES", [
    ["reviews-page", "REVIEWS PAGE", "Reviews page", "star", "One public page for the whole store: your rating across every branch, the badges earned from your reviews and the comments you pick."],
  ]],
  ["SYSTEM", [
    ["data", "DATA", "Data", "database", "How long reviews are kept, and clearing old reviews by hand."],
    ["ai-reports", "AI REPORTS", "AI reports", "sparkle", "The reports AI writes from the reviews for the dashboard's AI REPORTS tab. Switch them off to stop new ones: each report is a paid OpenAI request."],
  ]],
];
// Owners get every section but these, and see Branches without changing them (supabase/roles.sql agrees).
const ADMIN_ONLY = ["accounts", "data", "ai-reports"];
const groupsFor = (role) =>
  role === "superadmin" ? GROUPS : GROUPS.map(([t, items]) => [t, items.filter(([id]) => !ADMIN_ONLY.includes(id))]).filter(([, items]) => items.length);

// The section opened last (this browser tab), for the plain /#/settings address.
const TAB_KEY = "settings_tab";
const savedTab = (sectionOf) => {
  try {
    const key = sessionStorage.getItem(TAB_KEY);
    return sectionOf(key) ? key : "branches";
  } catch {
    return "branches";
  }
};

// SETTINGS (the super admin, and owners without Accounts, Data, AI reports or branch changes; see supabase/roles.sql): branches
// (links, QR codes, logins), accounts, the questions' wording, the rating page's falling effect, the reviews page, data,
// and AI reports on / off.
// Shares the dashboard's full-page look and light / dark theme; the sidebar becomes Settings' own menu (its sections
// in groups, and DASHBOARD to go back). Each section has its own address (src/core/routes.js, SETTINGS_ROUTES).
// To add a section: a component in sections/, a line in GROUPS, an address in SETTINGS_ROUTES and a line in the
// body below.
// role: "superadmin" or "owner". section: the section in the address (null for plain /#/settings: the one opened last).
// onOpenSection(key): opens a section. onOpenDashboard(tab): opens one of the dashboard's tabs (null: the one
// open before Settings).
export default function SettingsPage({ email, role, section, onOpenSection, onOpenDashboard }) {
  const [theme, toggleTheme] = useAdminTheme();
  const nav = useSidebar();
  const nextTheme = theme === "dark" ? "light" : "dark";
  const isAdmin = role === "superadmin";
  const groups = groupsFor(role);
  const sectionOf = (key) => groups.flatMap(([, items]) => items).find(([id]) => id === key);
  const tab = sectionOf(section) ? section : savedTab(sectionOf);
  const [, , title, icon, about] = sectionOf(tab);
  const [actionSlot, setActionSlot] = useState(null);
  const [toast, notify] = useToast();
  const branchState = useBranches();
  const questions = useQuestionDraft();
  const effect = useEffectDraft();
  const reviewsPage = usePageDraft("reviews");
  // leaving Settings in the page itself (no browser warning for that): ask first if something isn't saved
  const leave = (go) => () => {
    const what = questions.dirty
      ? "question"
      : effect.dirty
        ? "effect"
        : reviewsPage.dirty
          ? "reviews page"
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
    if (!isAdmin) return;
    reloadAccounts();
    checkAdminFunction().then(({ error }) =>
      setFn(!error ? { state: "ready", message: "" } : { state: error.setup ? "setup" : "error", message: error.message })
    );
  }, [reloadAccounts, isAdmin]);

  // plain /#/settings: swap in the section's own address, so Back and reload work as expected
  useEffect(() => {
    if (section !== tab) go(SETTINGS_ROUTES[tab], { replace: true });
  }, [section, tab]);

  useEffect(() => {
    try {
      sessionStorage.setItem(TAB_KEY, tab);
    } catch {
      /* storage blocked */
    }
  }, [tab]);

  const counts = {
    branches: branchState.loading || branchState.missing ? null : branchState.branches.length,
    accounts: !isAdmin || accounts.loading || accounts.missing ? null : accounts.list.length,
    questions: questions.loading ? null : questions.draft.length,
  };

  const menu = {
    onBack: () => {
      nav.closeDrawer();
      leave(() => onOpenDashboard(null))();
    },
    groups: groups.map(([groupTitle, items]) => ({
      title: groupTitle,
      items: items.map(([key, label, page, itemIcon]) => [key, label, page, itemIcon, counts[key] ?? undefined]),
    })),
  };

  return (
    <Card wide theme={theme} className={`dash-app ${nav.open ? "nav-open" : "nav-closed"}`}>
      <Sidebar
        view={tab}
        menu={menu}
        onChange={(key) => {
          nav.closeDrawer();
          if (key !== tab) onOpenSection(key);
        }}
        pending={0}
        open={nav.open}
        onToggle={nav.toggle}
        drawer={nav.drawer}
        onCloseDrawer={nav.closeDrawer}
        account={{ email, role, scope: "All branches" }}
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
          <div className="dash-title set-title">
            <h1>
              <span className="set-title-icon" aria-hidden="true">
                <Icon name={icon} size={18} />
              </span>
              {title}
            </h1>
            <p className="set-about">{about}</p>
          </div>
          <div className="tools set-tools">
            <span className="set-action" ref={setActionSlot} />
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

        <HeadSlot.Provider value={actionSlot}>
          <section className={`set-panel set-panel-${tab}`} aria-label={title} key={tab}>
            {tab === "branches" && (
              <BranchesSection
                branchState={branchState}
                readOnly={!isAdmin}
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
            {tab === "questions" && <QuestionsSection questions={questions} isAdmin={isAdmin} notify={notify} />}
            {tab === "effects" && <EffectsSection effect={effect} notify={notify} />}
            {tab === "reviews-page" && (
              <ReviewsPageSection page={reviewsPage} notify={notify} />
            )}
            {tab === "data" && (
              <div className="set-narrow">
                <KeepDataSection branches={branchState.branches} notify={notify} />
                <ClearDataSection branches={branchState.branches} />
              </div>
            )}
            {tab === "ai-reports" && (
              <div className="set-narrow">
                <AiReportsSection notify={notify} />
              </div>
            )}
          </section>
        </HeadSlot.Provider>
      </div>
      {toast}
    </Card>
  );
}
