# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Any other AI tool: read this whole file before changing anything. Ignore `../CLAUDE.md` (in the Downloads folder): it is
the brief for a different project (Mizan, a Flutter POS) and is only loaded because this folder sits inside Downloads.

## What this is

- **BLEND Drive-Thru Coffee's guest rating site.** Guests scan a QR code and rate their visit (star questions plus optional
  boxes). The owner team reads the results in a dashboard, follows up low ratings and gets AI reports. There is one company
  per deployment, with any number of branches.
- **Stack.** React 18 + Vite 6 in plain JavaScript/JSX (no TypeScript in `src/`). Supabase provides Postgres with
  row-level security, Auth, Realtime and Edge Functions (Deno/TypeScript). The only other runtime dependency is
  `qrcode-generator`. There is no router library, state library, CSS framework or UI kit: keep it that way.
- **Branches.** `main` is the finished single-shop BLEND site (tag `v1-single-shop`). `saas` is the multi-shop version
  called **Rately** (see "The saas branch"). Don't switch branches without telling the owner first.
- **README.md** is the owner's operating guide: setting up a company, roles, which SQL file to run when, security and
  data retention. Read it for anything about running the site. Where its folder map differs from the code, trust the
  code. For example, it lists dashboard hooks that no longer exist (`useReviews`, `usePreviousPeriod`) and leaves out the
  Customers tab, `fields.js`, `queryCache.js` and the Telegram files.

## Commands

```
npm install
npm run dev       # Vite dev server
npm run build     # production build to dist/ (also writes dist/_headers with the security policy)
npm run preview   # serve the built dist/
npm run dev:marketing     # Rately's website (marketing/), dev server
npm run build:marketing   # Rately's website, built into marketing/dist/
```

- **There is no test suite and no linter config.** Don't run `npx eslint`. To check a change:
  - run `npm run build`;
  - open every screen you touched in English and Arabic, light and dark theme, at phone and desktop widths;
  - check it with each role that can see that screen.
- **`.env`** holds `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (template: `.env.example`). The values are built
  into the site. They point at the **live** BLEND project, so never test against them. For a test build, use a separate
  Supabase test project or mock values set for that build only, in a scratch copy, not in `.env`.
- **SQL is run only by the owner**, by hand, in the Supabase SQL Editor. Never run it yourself. Tell the owner which
  file(s) to run, in what order, and what they should see afterwards.

## Architecture (the parts that span several files)

1. **Two apps in one bundle.** `src/App.jsx` routes by URL hash (`src/core/routes.js`, `src/core/useHashRoute.js`).
   - Customer pages: `/` (the rating page, loaded at once) and `/#/reviews` (loaded only when opened).
   - Owner area: `/#/login`, `/#/dashboard/<tab>` and `/#/settings/<section>`, all loaded only when opened through
     `src/admin/AdminArea.jsx`.
   - So customers download only the rating page. Unknown or old addresses are tidied by `tidyRoute()`.
2. **Start-up order** (`src/main.jsx`):
   - refuse to run inside another site's frame;
   - fetch `site_settings` (3 s timeout; a splash screen shows after 400 ms);
   - call `applyQuestionSettings`, `applyFieldSettings`, `applyEffectSettings` and `applyPageSettings`;
   - render inside `ErrorBoundary`.
3. **Starting values vs saved settings.** `src/config/*` is plain data: how a new company starts. Admins change most of
   it in Settings, and the saved JSON in the `site_settings` table wins. There is one row per key: `questions`, `fields`,
   `effect`, `reviews_page`, `retention` and `ai_reports`.
   - `src/core/*` merges the two and checks every saved value (`mergeQuestions`, `mergeFields`, `readEffect`,
     `readReviewsPage`, `readKeep`). A missing or broken value falls back to the default instead of breaking a page.
4. **Shared live lists.** `QUESTIONS` (`core/questions.js`), `FIELDS` (`core/fields.js`), `EFFECT` (`core/effect.js`)
   and `PAGES` (`core/pages.js`) are module-level objects that the `apply*` functions refill in place.
   - Read them while rendering; never copy them at import time.
   - Always import questions from `core/questions.js`, never from `config/questions.js`.
5. **One file per table or service** in `src/core/`. Screens never call `supabase` directly.
   - `reviews.js`: the reviews table, dashboard functions and Realtime (`onNewReview`, `onReviewsDeleted`).
   - `branches.js`: branches. `accounts.js`: accounts.
   - `siteSettings.js`: the only file that touches `site_settings`.
   - `auth.js`: the only file that uses Supabase Auth.
   - `aiReports.js`: AI reports.
   - Data functions return `{ data, error }` and don't throw. Network calls have timeouts (`AbortController`).
6. **The rating page stays small.** Customer code calls the REST API with plain `fetch` (`core/env.js`,
   `core/rest.js`, `customer/lib/submitReview.js`, `customer/lib/branch.js`) instead of loading supabase-js. Never
   import `core/supabase.js` or admin code into `src/customer/`.
7. **Import boundaries.**
   - `customer/` and `admin/` never import from each other.
   - Inside `admin/`, `dashboard/` and `settings/` never import from each other.
   - Shared code lives in `admin/shell/`, `admin/exports/`, `core/`, `ui/` and `effects/`.
8. **The database does the counting.** Dashboard numbers and lists come from Postgres functions in
   `supabase/dashboard.sql`: `dashboard_stats`, `dashboard_reviews`, `dashboard_review_rows`, `dashboard_followup`,
   `dashboard_customers` and `dashboard_customer_visits`. Only totals and one page of rows reach the browser.
   - AI report numbers come from `ai_report_stats()`.
   - The Calendar counts a month itself (`admin/dashboard/lib/summary.js`) only when `dashboard_stats` is missing. The
     two must count the same way: change one, change the other.
9. **Client cache** (`admin/dashboard/lib/queryCache.js`):
   - Results are kept by key (`stats|…`, `rv|…`, `fu|…`, `rows|…`, `page|…`; the list keys are in `lib/listQueries.js`),
     so a tab opened before shows at once and refreshes quietly.
   - New reviews (Realtime) and a check every minute refresh what is on screen. Signing out clears the cache.
   - Instant on-screen changes go through `patch()` (see `patchContacted`, `useDashboardStats().adjust`).
10. **Security lives in the database** (`supabase/schema.sql`, `supabase/roles.sql`). The interface only hides things
    for convenience.
    - Row-level security uses `app_role()`, `app_branch()` and `can_see_branch()`. The sign-in hook
      `custom_access_token_hook` refuses accounts without a role.
    - The role is read from `session.user.app_metadata.role` (`core/auth.js`).
    - **admin** sees everything. **owner** sees every branch, plus Settings without Accounts, Data or AI reports, and
      Branches as read-only. **branch** sees its own branch's dashboard, without the Branches tab.
    - Customers can only insert a review. The `check_review_limits` trigger caps ratings per device and per branch per
      hour. Each review's id is made on the phone, so a retried send never makes a duplicate.
11. **Errors.**
    - Every error line people see is in `src/errors/messages.js` (`RATE`, `RATE_AR`, `REVIEWS_PAGE`, `LOGIN`,
      `DASHBOARD`, `SETTINGS`). Never write one inline.
    - `errors/database.js` works out the kind of database error: `isMissingSetup` (shows "run the SQL file"),
      `isNotAllowed`, or a limit code.
    - `ui/ErrorBoundary.jsx` turns a crash into a RELOAD screen. A blank page is never acceptable.
12. **Older databases keep working.** Code notices a missing table, column or function and carries on without it. For
    example, `submitReview` resends without `order_type` or `answers`, and Settings shows a "one-time database update"
    notice. Keep this pattern whenever you add database parts.

## Feature map (where things live)

| Feature | Front end | Database / server |
|---|---|---|
| Rating page `/` (`?branch=<code>&type=inhouse\|takeaway`) | `customer/RatePage.jsx` + `customer/components/` (Questions, WhyBox "What was wrong?", OrderBox, CommentBox, ExtraBox = boxes admins add, ContactBox, CharLimit, ThankYou, RateLimited, BranchUnavailable); `customer/lib/` | REST insert into `reviews`; `branch_for_rating()`; `check_review_limits` trigger (schema.sql) |
| Questions and boxes | `config/questions.js`, `config/fields.js`, `core/questions.js`, `core/fields.js`; Settings > Questions (`QuestionsSection`, `QuestionCard`, `FieldCard`, `lib/useQuestionDraft.js`) | columns `speed`, `staff`, `coffee` + spare `q4`, `q5`; `reasons` and `answers` (jsonb); `order_details`, `comment`, `contact_name`, `contact_phone`; `clear_question_ratings()` |
| EN / AR | `config/language.js`, `customer/lib/language.js`, `customer/components/LangSwitch`; `RATE_AR` in messages.js | — |
| Effects (lines + falling pictures) | `effects/` (LineArt + `lines.js`; FallingLayer + `themes.js` + `icons/`), `core/effect.js`; Settings > Effects | `site_settings` "effect" |
| Public reviews page `/#/reviews` | `customer/ReviewsPage.jsx`, `config/pages/`, `core/pages.js`; Settings > Reviews page | `public_reviews_summary()` (totals and picked comments only, never phone numbers) |
| Sign-in | `admin/login/` (`loginLock.js`: 5 wrong passwords, then 1 minute wait; one generic error) | Supabase Auth + JWT hook |
| Dashboard frame | `admin/dashboard/Dashboard.jsx`; `admin/shell/` (Sidebar with `TABS` and who sees each, useSidebar, admin.css, Pickers.css, Popover, SelectMenu, Modal, useAdminTheme, useBranches) | — |
| Dashboard tabs | `admin/dashboard/tabs/<overview\|reviews\|followup\|calendar\|customers\|branches\|ai>/`; shared parts in `dashboard/components/`, `hooks/`, `lib/` | `dashboard.sql` functions; `markContacted` |
| Customers + WhatsApp sending | `tabs/customers/` (CustomersTab, CustomerHistory pop-up, SendPanel, Pager) | `dashboard_customers()`, `dashboard_customer_visits()` |
| Exports | `admin/exports/csv.js` (blocks spreadsheet formulas), `pdf.js` | — |
| Settings | `admin/settings/SettingsPage.jsx` (`GROUPS`, `ADMIN_ONLY`); `sections/`, `components/`, `lib/` (draft hooks) | RLS on `site_settings` (roles.sql) |
| Branches + QR codes | Settings > Branches (`BranchesSection`, `BranchCard`, `BranchDialogs`, `lib/qr.js`); `core/branches.js`; `config/orderTypes.js` | `branches` table, `admin_delete_branch()` |
| Accounts | Settings > Accounts; `core/accounts.js` | `admin_list_accounts()`, `admin_set_account_role()`, `set_user_role()` (roles.sql); Edge Function `supabase/functions/admin-accounts/` |
| Keeping and clearing data | Settings > Data (`KeepDataSection`, `ClearDataSection`); `core/retention.js` | `kept_months()`, `delete_old_reviews()` (pg_cron every night), `review_cleanup_status()` |
| AI reports | `tabs/ai/` (AiReportsTab, ReportPickers, ReportSheet); `core/aiReports.js`; Settings > AI reports | `supabase/ai-reports.sql` (`ai_reports`, `ai_report_stats()`, `run_ai_reports()`, schedule at 9:00 Beirut time); Edge Function `supabase/functions/ai-report/` (its instructions are at the top of `index.ts`; `supabase/ai-report-prompt.md` says what a good report finds) |
| Telegram alerts (low ratings) | none | `supabase/telegram.sql` (sends with pg_net after each insert; settings in schema `private`), `supabase/telegram-webhook/index.ts` ("Mark as contacted" button). The setup steps are at the top of these two files: README has no Telegram section, although both files point to one. |
| Keeping Supabase awake | — | `.github/workflows/keep-awake.yml` (GitHub secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY`) |
| Branding | `config/brand.js` (also read by `vite.config.js`: keep it plain data), `config/palette.css`, `public/brands/<id>/` | — |
| Security policy and headers | `vite.config.js` (CSP meta tags + `dist/_headers`) | — |
| Test data | — | `supabase/test-data.sql` and `ai-test-data.sql` (every row has a hidden test device id), removed by `remove-test-data.sql` and `remove-ai-test-data.sql` |

## How to add or change things without breaking others

- **A Settings section:**
  - a component in `settings/sections/`;
  - a line in `GROUPS` (`SettingsPage.jsx`);
  - an address in `SETTINGS_ROUTES` (`core/routes.js`);
  - a line in the page body.

  Decide whether owners may use it (`ADMIN_ONLY`), and enforce the same rule in `roles.sql`.
- **A dashboard tab:**
  - its address in `TAB_ROUTES` (`core/routes.js`);
  - a row in `TABS`, with the roles that see it (`admin/shell/Sidebar.jsx`);
  - a folder in `dashboard/tabs/`, rendered from `Dashboard.jsx`.

  Load its data with a database function and a `queryCache` key.
- **A saved setting:**
  - read and save it in `core/siteSettings.js`; add it to `KEYS` only if the rating page needs it at start-up;
  - write a `read…()` check with defaults in `core/`;
  - if it has a save bar, add a draft hook like `lib/useEffectDraft.js`. It holds loading, error, missing, saved, draft,
    dirty and save, plus the "leave without saving?" warnings. Add it to the leave check in `SettingsPage.jsx` too;
  - say who may write it in `roles.sql`.
- **A question in code:** follow the steps at the top of `config/questions.js`. The SQL `alter table` must run *before*
  the site is published. Never reuse a key for a question that now means something else. Up to 2 more questions need
  no code at all: Settings > Questions puts them in `q4` and `q5`.
- **A column in `reviews`:** update every one of these:
  - `schema.sql` (`add column if not exists`);
  - the insert (`RatePage.jsx` / `submitReview.js`, with a fallback for databases that don't have the column yet);
  - the functions in `dashboard.sql` that list columns, and their copies in `upgrade-fast-dashboard.sql`;
  - `csv.js` and `pdf.js`;
  - `private.telegram_message()` in `telegram.sql`;
  - `ai_report_stats()` if the AI reports should use it.
- **An order type:** add it to `config/orderTypes.js` *and* to the `order_type` check in `schema.sql`.
- **An error line:** put it in `errors/messages.js` (and in `RATE_AR` if it shows on the rating page).
- **An icon:** add a path to `PATHS` in `ui/Icon.jsx` (24×24 grid, thin stroke, takes the text colour). If questions may
  use it, add it to `QUESTION_ICONS` too.
- **A colour:** add a variable in `config/palette.css`. If the dashboard uses it, add a `--light-*` twin as well.
  Stylesheets use `var(--…)`, and `color-mix()` for tints. No raw hex codes in component CSS.
- **SQL:**
  - edit the file that owns the object;
  - keep files safe to run again (`create or replace`, `if not exists`, `drop … if exists`);
  - keep `upgrade-fast-dashboard.sql` in step with the `dashboard.sql` and `roles.sql` objects it copies.
- **Numbers that must match in two places:**

  | In the code | In SQL |
  |---|---|
  | `RATINGS_PER_HOUR`, `BRANCH_RATINGS_PER_HOUR` (`config/settings.js`) | `schema.sql` |
  | `LOW_RATING_MAX` | `max_stars` in `telegram.sql` |
  | `KEEP_CHOICES` (`core/retention.js`) | `kept_months()` |
  | `REASON_MAX`, `ORDER_MAX` (`core/questions.js`), `ANSWER_MAX` (`core/fields.js`) | the checks in `schema.sql` |
- **Watch out for these:**
  - **Page zoom.** Desktop pages (1024 px and wider) are drawn at 90% zoom (`ui/styles/base.css`). Full heights use
    `calc(100vh / var(--page-zoom))`. Code that positions things from screen coordinates reads `ui/zoom.js`.
  - **`$$` in SQL.** Editing SQL from a script with JavaScript `String.replace(a, "text")` turns `$$` into `$`. That
    caused "syntax error at or near $" in the SQL Editor three times. Use `replace(a, () => text)`.
  - **Scratch copies.** In a scratch copy of the project, `node_modules` may be a junction to the real one. Never
    `rm -rf` such a folder.

## Code style (match the code around you)

- Function components and hooks, ES modules, double quotes, semicolons, 2-space indent. Match the wrapping of the file
  you are in.
- Each file starts with a short capitalised summary line, for example `// SITE SETTINGS: the only file that reads and
  changes the site_settings table`.
- Comments explain *why* in plain English and name the other files that must stay in step.
- No new dependencies without asking. No TypeScript in `src/` (the Edge Functions are TypeScript for Deno).
- Each page or feature has its own CSS file next to it. Class names are short and start with the area: `side-*` sidebar,
  `set-*` Settings, `q-*` questions, `dash-*` dashboard, `sk-*` skeletons, `tbtn` buttons, `panel` cards.
- Respect `prefers-reduced-motion`.
- Owner-area buttons and menu items are in capitals (SAVE CHANGES, DISCARD, DOWNLOAD QR, MAKE REPORTS, OVERVIEW).
  All other text is plain English in sentence case, with no jargon.
- Accessibility: every control has a label, tab lists use `role="tab"` with arrow keys, and focus is always visible.

## The owner's taste in UI/UX (from their choices so far)

- **Overall feel.** High-end, classy, clean and professional. Never "basic", and never something that looks like a
  default AI design. Buttons look classic and businesslike.
- **BLEND's look** (keep this palette unless the owner asks otherwise):
  - warm near-black surfaces;
  - gold accents (`--accent #E0BC62`, `--accent-soft #c2a47a`) and cream text;
  - a light theme of warm sand and cream, never plain white ("too white" was rejected);
  - fonts: Montserrat for text, Courier Prime for the brand name, Allura for the script line "Your opinion matters!",
    Cairo for Arabic.
- **Decoration.** Fine gold line art (arches). Thin line icons: the owner picked fine-line icons and turned down common
  icon sets. Comment avatars are a person icon without the black arc over the head.
- **Motion.** Subtle and purposeful:
  - numbers count up once, slowly;
  - a soft shine on key figures;
  - falling pictures at full opacity: snow rather than snowflakes, and no lanterns in the Ramadan & Eid theme.
  - Never spinning, double rings, confetti or a thank-you burst.
- **Loading and updates.** Skeletons rather than "Loading…" text or progress lines. Lists update live instead of having
  refresh buttons.
- **Layout.**
  - Compact rows and little scrolling.
  - A sidebar that folds to an icon strip with tooltips.
  - Live previews at the top, with the choices underneath.
  - Long lists split by day: today open, older days folded.
  - Side panels can be hidden.
  - Details open in a pop-up.
  - No tick boxes showing all the time: a button turns them on (on Customers it is SEND MESSAGE, then SELECT ALL
    and CONTINUE).
- **Controls.** Custom dropdowns: one choice, closes on pick, opens upward when there's no room below. No helper lines
  such as "Pick one", and no explanations the owner didn't ask for.
- **Rating page.**
  - The star questions come first. Name and phone appear only after the last star question.
  - The phone box starts with 961 and takes numbers only.
  - Two stars or fewer opens "What was wrong?", whose last choice, "Other", jumps to "Tell us more".
  - Character limits show only once they are reached.
  - The EN | AR pill sits in the card's top-right corner. Only the form translates; the title and subtitle stay as
    they are.
- **Public reviews page.** Picked comments get a random fond name ("Blend Lover", "Blend's Lovely Client", "Blend's
  Customer", "Blend's Addict"), never "guest". The page shows "Earned by our guests" badges with count-up numbers.

## How the owner works (follow this)

- **Suggest first.** For anything bigger than a small fix, explain the plan and wait for "do it". When the owner says
  "tell me before" or "answer first", change nothing.
- **Design work goes through mock-ups first.** Usually 3 different options, shown as a page the owner can open (an
  artifact). The owner picks one and asks for edits on copies ("make a copy of A and…", "keep the first one untouched"),
  then says "apply it in our project". Never change an approved design without asking.
- **Fix "in a private professional way".** Make the smallest change that solves the problem: no extra functions,
  options, abstractions or code that weren't needed. Reliability comes first: no crashes, no blank pages, and the site
  copes with being offline, slow or missing data.
- **Commit and push only when the owner says so.** Commit messages are one plain-English line naming what changed (see
  `git log`). Don't stage files otherwise (no `git mv`). To look at an old version, use `git archive` or `git show`, not
  `git stash`.
- **Supabase:**
  - no SQL runs, destructive calls or live-database tests by the AI;
  - sample or mock data never goes into `src/` or the live database (only the test-data SQL files, removed with their
    `remove-*.sql`);
  - never clear test data with Settings > Data: it deletes by date, real reviews included.
- **Secrets.** Never commit `.env` or any secret. The Telegram bot token is pasted only into the SQL Editor, never
  saved in a file.
- **Don't re-run network downloads** without asking.
- **"stop"** means stop running tasks and wait.
- **Reading the owner's messages.** They write fast and informally. Read for the intent, and ask one short question
  only when a request is really unclear. Reply in short, plain English.

## Design references

- **UI kits and sites the owner pointed to for inspiration:** magicui.design, shadcn/ui, reactbits.dev, Skiper UI and a
  UI kit site the owner calls "board.ui". For the sidebar: a Dribbble "Task Dashboard" exploration, Figma community
  sidebar templates and an Instagram post.
- **The falling-pictures idea:** BLEND's own website, blendbyferasnaffaa.com (falling autumn leaves).
- **Rately (the SaaS) brand:**
  - colours: wine #7E0A21, maroon #3C0410, cream #FCF2E4;
  - slogan: "Better Insights Better Experiences.";
  - logo: a wine "R" with a four-point sparkle and a rounded "Rately" wordmark. Only a PNG exists so far; the SVG is
    still needed.
- **Rately competitors reviewed:** Ovation, QuickFeedback, MENU TIGER, HappyOrNot, Momos, Birdeye, Zonka, CustomerHero.
  None is fully in Arabic, and the restaurant-focused ones hide their prices behind demos.
- **Marketing pages:** never invent testimonials, customer logos, results, statistics or prices. Use clear placeholders
  and label sample data.

## Rately's website (`marketing/`)

- The page for rately.com that sells Rately to shop owners. It is the owner's approved Design 9, version 1, with the "Why
  Rately" part (six specialties, six café scenes) from their approved Features V6h, and holds only what is in those designs.
  It shares nothing with `src/` except `node_modules`: never import between the two.
- React in plain JSX, one folder per part in `marketing/src/sections/`. `marketing/build.mjs` writes the finished page
  into the HTML, so it can be read before the scripts load. `marketing/README.md` says where to change each thing.
- The result numbers count up from 0 with a plus sign, once, when they come into view. Each names its study: never change
  a number without its source. Logos, names and dashboard numbers are samples and keep their "Sample" labels. No prices.
- `marketing/src/config/site.js` holds the WhatsApp number and the sign-in address. The build warns while they are empty.
- Screens of 1024 px and wider see it at 90% (`marketing/src/styles/base.css`), phones and tablets at full size.
- English only so far; Arabic is planned.

## The saas branch (Rately)

- **What it adds:**
  - `tenants/<slug>/`: each shop's look and words (`brand.js`, `palette.css`, `questions.js`, `fields.js`,
    `language.js`, `orderTypes.js`, `effect.js`, `reviewsPage.js`, `public/`). `_template/` is used for shops without a
    folder; `tenants/README.md` explains the rest.
  - `superadmin/`: the super admin site. `npm run dev:admin` runs it and the build puts it in `dist/admin/`.
  - `supabase/migrations/001–004`: shops, AI reports per shop, Telegram per shop, super admin.
  - `scripts/build.mjs`: `npm run build [slug|admin]` builds into `dist/<folder>/`.
  - `scripts/new-shop.mjs`: `npm run new-shop <slug>`.
  - `deploy/nginx.conf.example`.
  - To see one shop locally, put `VITE_SHOP=<slug>` in `.env`.
- **Decisions already made:**
  - each shop has its own subdomain (`blend.rately.com`); only the owner creates shops, in super admin;
  - shop users are owner or branch only, with no shop-admin role;
  - one plan for every shop, priced per branch;
  - AI reports use the owner's OpenAI key;
  - one shared Telegram bot;
  - the marketing site is in English and Arabic; super admin is English only;
  - BLEND becomes shop #1, and its old address must redirect so printed QR codes keep working.
- **Testing.** Test only on a separate Supabase test project or a local Postgres, never on the live BLEND project.
- **Open questions** (ask the owner; don't decide alone):
  - Should the old `supabase/ai-reports.sql` and `telegram.sql` be deleted on `saas`?
  - Should `admin.rately.com` be limited to certain IP addresses?
  - ORIGINAL WORDING currently resets to the shop folder's questions, not the business-type templates. Is that right?
