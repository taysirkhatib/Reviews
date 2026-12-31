import { useEffect, useState } from "react";
import AppBar from "../../ui/AppBar";
import Card from "../../ui/Card";
import Icon from "../../ui/Icon";
import { signOut } from "../../core/auth";
import { PAGES } from "../../core/pages";
import { SETTINGS_ROUTES, go } from "../../core/routes";
import Sidebar, { tabsFor } from "../shell/Sidebar";
import useAdminTheme from "../shell/useAdminTheme";
import useBranches from "../shell/useBranches";
import useSidebar from "../shell/useSidebar";
import { useToast } from "../shell/Toast";
import { HeadSlot } from "./components/SectionHead";
import BranchesSection from "./sections/BranchesSection";
import EffectsSection from "./sections/EffectsSection";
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
    ["branches", "BRANCHES", "Branches", "store", "Each branch's rating links and QR codes."],
  ]],
  ["RATING PAGE", [
    ["questions", "QUESTIONS", "Questions", "chat", "How the rating page's questions and boxes read, in English and Arabic: wording, order, icon, required, the “What was wrong?” choices after a low rating, and the boxes under the questions (edit, delete, add)."],
    ["effects", "EFFECTS", "Effects", "sparkle", "Decorate the rating page on every branch: fine lines on the rating card, and pictures that fall for the season or the brand."],
  ]],
  ["CUSTOMER PAGES", [
    ["reviews-page", "REVIEWS PAGE", "Reviews page", "star", "One public page for the whole store: your rating across every branch, the badges earned from your reviews and the comments you pick."],
  ]],
];
// What a login sees of it: an owner everything, a custom login its own pages ("branches" there is the dashboard's tab).
// Reviews page only while super admin has it on (a login with nothing else, whose page was switched off just now, keeps it
// until it goes somewhere: AdminArea.jsx then closes Settings).
const only = (groups, shows) => groups.map(([title, items]) => [title, items.filter(([key]) => shows(key))]).filter(([, items]) => items.length);
function groupsFor(pages) {
  const own = pages ? only(GROUPS, (key) => key !== "branches" && pages.includes(key)) : GROUPS;
  const on = PAGES.reviews.enabled ? own : only(own, (key) => key !== "reviews-page");
  return on.length ? on : own;
}
const sectionOf = (key, groups) => groups.flatMap(([, items]) => items).find(([id]) => id === key);

// The section opened last (this browser tab), for the plain /#/settings address.
const TAB_KEY = "settings_tab";
const savedTab = (groups) => {
  const first = groups[0][1][0][0];
  try {
    const key = sessionStorage.getItem(TAB_KEY);
    return sectionOf(key, groups) ? key : first;
  } catch {
    return first;
  }
};

// SETTINGS (owners, and custom logins with one of its pages; the database agrees: supabase/migrations/005_superadmin_shops.sql): the branches' links and QR codes, the
// questions' wording, the rating page's falling effect and the reviews page. Everything else about a shop is managed in
// super admin (superadmin/).
// Shares the dashboard's full-page look and light / dark theme; the sidebar becomes Settings' own menu (its sections
// in groups, and DASHBOARD to go back). Each section has its own address (src/core/routes.js, SETTINGS_ROUTES).
// To add a section: a component in sections/, a line in GROUPS, an address in SETTINGS_ROUTES and a line in the
// body below.
// account: { username, role, title, pages }. lockedBranchId: the branch of a custom login that has one. section: the section in the address (null for plain /#/settings: the one opened last).
// onOpenSection(key): opens a section. onOpenDashboard(tab): opens one of the dashboard's tabs (null: the one
// open before Settings).
export default function SettingsPage({ account, lockedBranchId = null, section, onOpenSection, onOpenDashboard }) {
  const [theme, toggleTheme] = useAdminTheme();
  const nav = useSidebar();
  const nextTheme = theme === "dark" ? "light" : "dark";
  const groups = groupsFor(account.pages);
  const tab = sectionOf(section, groups) ? section : savedTab(groups);
  const [, , title, icon, about] = sectionOf(tab, groups);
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
    questions: questions.loading ? null : questions.draft.length,
  };

  const menu = {
    onBack: tabsFor(account).length
      ? () => {
          nav.closeDrawer();
          leave(() => onOpenDashboard(null))();
        }
      : null,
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
        account={{ ...account, scope: lockedBranchId ? branchState.branches[0]?.name : "All branches" }}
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
            {tab === "branches" && <BranchesSection branchState={branchState} />}
            {tab === "questions" && <QuestionsSection questions={questions} notify={notify} />}
            {tab === "effects" && <EffectsSection effect={effect} notify={notify} />}
            {tab === "reviews-page" && <ReviewsPageSection page={reviewsPage} notify={notify} />}
          </section>
        </HeadSlot.Provider>
      </div>
      {toast}
    </Card>
  );
}
