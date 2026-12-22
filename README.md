# Customer rating site (React + Vite + Supabase)

A rating page for customers (`/`), an owner dashboard and an admin Settings page (both behind the login at
`/#/login`), for one company per deployment. A company can have several **branches**, each with its own QR
code, rating link and logins (see "Branches").
It is set up for **Blend Drive-Thru Coffee**; see "Set up a new company" below to reuse it.

## Set up a new company
Each company gets its own copy of this site (its own branch, fork or folder), its own deployment and its own
Supabase project. Only these three files change:

| File | What goes in it |
|---|---|
| `src/config/brand.js` | Name, ® mark, subtitle, browser tab title, logo, favicon, web fonts, the divider mark and thank-you badge, a short `id` (used in export file names) |
| `src/config/questions.js` | The questions: wording (English and Arabic), short dashboard names, icons, order, and their database keys |
| `src/config/orderTypes.js` | The order types (in-house, takeaway / delivery): one rating QR code per type for each branch |
| `src/config/language.js` | The EN / AR switch on the rating page: the Arabic words of the form (questions are worded in Settings > Questions) |
| `src/config/palette.css` | Every colour (accent, background, text, buttons, borders, the dashboard's dark and light themes, the PDF report) and the three font families |

**Brand assets** (logo, favicon) go in `public/brands/<id>/`, e.g. `public/brands/acme/logo.svg`, and are
written in `brand.js` without `public/`: `logo: "brands/acme/logo.svg"`. Leave `logo: null` to show the
name as text instead.

**Supabase (one project per company):**
1. Create a new project at supabase.com.
2. In `supabase/schema.sql`, replace the three question columns (`coffee`, `speed`, `staff`) with one column per key in
   `questions.js`. Then paste the whole file into **SQL Editor** and run it.
3. Run `supabase/roles.sql` in the SQL Editor too (admin / owner / branch roles), then `supabase/dashboard.sql` (the
   dashboard's numbers and lists).
4. **Authentication → Users → Add user → Create new user** for you and for the shop owner, with **Auto Confirm User**
   ticked. Then give each a role in the SQL Editor (see "Accounts and roles" below).
5. **Authentication → Hooks → Add hook → Customize Access Token (JWT) Claims** → Postgres → `public` →
   `custom_access_token_hook`, and enable it. Accounts without a role can then no longer sign in.
   Do this only after step 4, or it locks you out too.
6. **Authentication → Sign In / Providers**: turn **Allow new users to sign up** off.
7. **Authentication → Sessions**: set the access token (JWT) expiry to **900** seconds (15 minutes). A removed role or a
   deleted account then loses access within 15 minutes instead of an hour; signed-in staff notice nothing, their
   sign-in renews by itself.
8. **Project Settings → API Keys**: copy the Project URL and the anon / publishable key into `.env`
   (copy `.env.example`), or into the hosting service's environment variables:
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. They are built into the site, so rebuild after changing them.
9. Run `npm install` and `npm run build`, then upload `dist/`. The site works from any folder on any static host.
10. Optional, to create logins from the Settings page: set up the server function (see "Branches").

Optional, in `src/config/settings.js`: `COUNTRY_CODE` (added to phone numbers for call / WhatsApp links),
`LOW_RATING_MAX` and `RATINGS_PER_HOUR` (keep the last one in step with the `3` in `schema.sql`), and
`EFFECT_THEMES` (the falling-effect themes admins can pick; leave out `"brand"`, the coffee beans, for a company
that doesn't serve coffee), and `DASHBOARD_LINES` (the fine arches in the owner dashboard's top-right corner;
`false` turns them off).

## Accounts and roles
Everyone signs in at `/#/login` (or by tapping the mark under the rating form twice). The pages:

| Address | Page |
|---|---|
| `/` | the rating page (a branch's QR code adds `?branch=<code>`) |
| `/#/reviews` | the public reviews page, one for the whole store: rating, badges, picked comments |
| `/#/login` | sign-in |
| `/#/dashboard` | the dashboard; its tabs are `/#/dashboard/reviews`, `/follow-up`, `/calendar`, `/customers`, `/ai-reports` and (owners and admins) `/branches` |
| `/#/settings` | Settings (admins; owners without Accounts, Data and AI reports, and Branches to look at only; others are sent to the dashboard), the section opened last. Each section has its own address: `/#/settings/branches`, `/accounts`, `/questions`, `/effects`, `/reviews-page`, `/data`, `/ai-reports` |

After signing in, everyone lands on the dashboard (or on the page they opened before signing in). Old links
(`/#/admin`, `/#/admin/dashboard`) still work. The addresses are in `src/core/routes.js`. An address on its own
opens nothing: without signing in every owner page shows the login, and the database checks every request.

What they see depends on the role you give their account in Supabase's SQL Editor:

```sql
select public.set_user_role('you@example.com',     'admin');              -- Settings + every branch's dashboard
select public.set_user_role('owner@example.com',   'owner');              -- every branch's dashboard + part of Settings
select public.set_user_role('manager@example.com', 'branch', 'downtown');  -- one branch's dashboard
select public.set_user_role('old@example.com',     null);                 -- no access
```

Once you are admin, you can do all of this in **Settings → Accounts** instead (changing roles there works right
away; creating accounts, new passwords and removing accounts need the server function from "Branches").

Accounts without a role **can't sign in** (the sign-in hook from step 5 refuses them with "This account has
no access"), and the database won't show them any reviews either. Only admins can delete reviews. A role
change applies at that person's next sign-in, or within 15 minutes if they're signed in (set-up step 7);
removing a role signs them out at that point. All of this is explained at the top of `supabase/roles.sql`, with a query that
lists every account and its role.

## Branches
Every review belongs to a branch. A company with one store has just one ("Main branch", renamed in Settings),
and nothing changes for it: the plain site address is that branch's rating page, so QR codes printed before
keep working.

**Opening a new branch** (admins, **Settings → Branches → NEW BRANCH**), three steps:
1. Its name (shown to customers under the logo) and link name, e.g. `downtown`, giving the rating link
   `https://your-site/?branch=downtown`.
2. Optionally, a login for the branch manager: email and a ready-made strong password.
3. Its two QR codes, one for **in-house** orders and one for **takeaway / delivery** (`?type=inhouse` /
   `?type=takeaway`; the list is in `src/config/orderTypes.js`). Customers see the same page from both; the
   dashboard shows which one each review came from (a tag, the Reviews tab's "Order type" filter, CSV / PDF).
   **DOWNLOAD QR** gives a print-ready image with the company, branch name and order type. Then the login
   details to send (**COPY LOGIN DETAILS**).
   Existing projects: run `supabase/schema.sql` once more (it adds the `order_type` column); until then ratings
   from these QR codes still save, without their type.

Each branch card can later copy its links, download its QR codes, add / reset / remove logins, rename the branch
(its link stays the same), close or reopen it, and delete it. A closed branch's QR code tells customers it isn't
taking ratings; its reviews and logins stay. **Delete branch** removes the branch and every review filed under it
for good (it offers them as a CSV first and asks you to type the branch's name). The main branch can't be deleted,
and a branch with logins can't either until they are removed. It needs the current `supabase/roles.sql` run once.

Who sees what: a **branch** login sees only its branch's dashboard (the database enforces it). **Owners** and
**admins** get a branch picker (All branches / one branch) and a BY BRANCH comparison on the Overview; their
tables and exports get a Branch column while showing all branches. Clear Data can be limited to one branch.

**Updating an existing project** (one that ran the older SQL files): run `supabase/schema.sql`, then
`supabase/roles.sql` again in the SQL Editor. Both are safe to re-run; existing reviews go to the main branch.

**The server function (once per project, to create logins from Settings).** Creating accounts needs
Supabase's secret key, which must never be in the website, so it runs in a small Supabase Edge Function:
1. Supabase → **Edge Functions → Deploy a new function → Via Editor**.
2. Name it `admin-accounts`, paste `supabase/functions/admin-accounts/index.ts`, **Deploy**.
3. In the function's settings, switch **off** "Verify JWT" / "Enforce JWT verification" (the function checks
   that the caller is an admin itself).

Until then Settings shows these steps; branches, links and QR codes work without it.

## Changing questions later
**In the website (admins and owners):** Settings > **Questions** rewords a question (and its short name), changes its
icon, reorders the questions, makes one required or optional, and edits its **"What was wrong?" dropdown**
(add, rename or remove choices; none = no dropdown). Saving shows the change to customers on
every branch straight away; **ORIGINAL WORDING** goes back to what `questions.js` says. It is saved in the
database (`site_settings`), so it survives new builds. (Existing projects: run `schema.sql` and then
`roles.sql` once more first; Settings says so until then.)

**ADD QUESTION** adds up to 2 more rated questions (5 in all), saved in the spare `q4` / `q5` columns. They show
everywhere the others do: the rating page, dashboard, charts, exports, AI reports and Telegram. **DELETE** on an
added question erases its ratings when you save (it asks first), so a question added later in its place starts
clean; owners can only delete one nobody has rated yet. (Existing projects: run
`supabase/upgrade-fast-dashboard.sql` once more, and `ai-reports.sql` / `telegram.sql` if you use them.)

**In the code:** adding or removing a question. Answers are stored under the question's `key` (a database
column), so old reviews stay with their question; removing one from `questions.js` keeps its old answers.
Adding a question needs a new column first. A question that now measures something else needs a **new** key
and column, so that old answers aren't mixed in. The SQL for both is at the top of `questions.js`.

**Name and phone.** Once a customer rates the last question (the last row of stars), two optional boxes appear: their name and their
phone / WhatsApp number. The line under them follows the rating: after a low rating (`LOW_RATING_MAX` ★ or
less on any question) "Sorry we missed the mark. Want us to make it right?", otherwise "Leave your number to
get discounts and offers." (both in English and Arabic, `src/config/language.js`). They are saved as
`contact_name` and `contact_phone`, show on every review in the Reviews table (and its search), the CSV / PDF
exports and the Telegram alert; low ratings also go to Follow-up. No database change is needed.

**"What was wrong?" after a low rating.** When a customer rates a question that has choices (`reasons` in
`questions.js`, or Settings > Questions) `LOW_RATING_MAX` ★ or less, a second box opens under it with a
one-choice dropdown (optional). Its last choice is always "Other": it takes the customer to "Tell us more"
with the keyboard open. "What was your order?" is a fixed optional box on every rating, just before "Tell us
more". They are saved in the `reasons` and `order_details` columns and show in Follow-up, the
Reviews table (searchable), the CSV / PDF exports and the Telegram alert. Existing projects: run `supabase/schema.sql` once more
(and `telegram.sql`, if you use the Telegram alerts) before publishing this version, or sending a low
rating fails.

## Effects: background lines and falling pictures
Settings > **Effects** (admins) decorates the rating page on every branch, in two parts.

**Background lines:** fine gold lines drawn behind the rating card, in the palette's `--accent-soft`: **None**,
**Classic** (arches rising from the bottom-left), **Both corners**, **Sunrise**, **Frame**, **Double lines** or
**Hanging**, and how strong they are (20% to 100%; lower is more see-through). They stay on every customer screen
and redraw to fit the card on any screen size. The designs are in `src/effects/lines.js`.

**Falling pictures:** Settings > **Effects** also picks pictures that fall gently over the rating form: **Off**, the brand theme
(coffee beans, the shop's cups, a caramel frappe and cinnamon, shown under the company's name; it is the only theme
whose pictures can each be switched on or off), **Winter**, **Autumn**,
**Ramadan & Eid** or **Spring**, and how many: Subtle, Normal or Lively. A preview shows it before saving; saving
applies both to every branch straight away. They are saved in `site_settings` like the questions, so they need no SQL.

The pictures never block a tap, stop on the thank-you screen, pause while the tab is in the background and calm
down for visitors who ask their phone for less motion. When the effect is off its code isn't even downloaded.
The themes (pictures, sizes, speeds, how they move) are in `src/effects/themes.js`, the pictures in
`src/effects/icons/`.

## Reviews page
One more customer page, with its link in Settings:

- **Reviews page** (`/#/reviews`): one page for the whole store (every branch together; one link). The average rating and how the stars split, "Earned by our guests" (three
  badges counted from the real reviews: how many there are, the best-rated question, the five-star visits; the
  best-rated one needs the current `supabase/schema.sql`), the comments you pick, and a button to rate a visit. Nothing a customer wrote appears here until an admin picks it in Settings > **Reviews page**, and
  you choose the name shown with it (left empty, it gets one of "Blend Lover", "Blend's Lovely Client", "Blend's Customer" or "Blend's Addict", always the same one for that comment). The numbers come from the database function
  `public_reviews_summary()`, which hands out only totals and the picked comments, never phone numbers.
The page can be switched off and its wording changed in Settings > **Reviews page**; switched off, it tells
visitors it isn't available. **Existing projects:** run `supabase/schema.sql` and then `supabase/roles.sql` once
more before publishing this version; until then the page says it can't load and Settings can't save it. The
link in Settings has its QR code and a **QR** button for a print-ready card.

The old suggestions & complaints page was removed: old `/#/feedback` links and QR codes now open the rating page.
Its table stays in the database until you run `supabase/schema.sql` and then `supabase/remove-feedback.sql` (that
deletes the saved messages).

## AI reports
Reports in the dashboard's **AI REPORTS** tab, written by themselves at 9:00 (Beirut):
- **Every Monday:** a weekly report on last week for each branch.
- **On the 1st of every month:** a monthly report on last month for each branch and, with 2+ branches, a monthly
  overview of the whole company that compares the branches.

| Account | Sees |
|---|---|
| Branch manager | their branch's weekly and monthly reports |
| Owner, 2+ branches | only the monthly company overview |
| Owner, 1 branch | that branch's weekly and monthly reports (they are its manager too) |
| Admin | everything |

One printable page each:
what changed and where (day part, order type, weekday, branch), what guests praise and keep asking for, and what
to do this week. The database counts every number (`ai_report_stats()`) and only calls a change a change when it
is larger than chance; OpenAI (`gpt-6-luna`) only writes the words, and the server checks its quotes and refs.

Set up once:
1. Run `supabase/ai-reports.sql` in the SQL Editor.
2. **Edge Functions → Deploy a new function → Via Editor**: name it `ai-report`, paste
   `supabase/functions/ai-report/index.ts`, Deploy. In its settings switch **off** "Verify JWT".
3. **Edge Functions → Secrets**: add `OPENAI_API_KEY` (from platform.openai.com → API keys). Optional:
   `OPENAI_MODEL` (default `gpt-6-luna`) and `OPENAI_EFFORT` (`low`, `medium`, `high`; default `medium`).
4. As an admin, in the dashboard's **AI REPORTS** tab press **MAKE REPORTS** once. That writes the latest reports and tells
   the schedule where the function is; from then on they come by themselves.

Only admins can press **MAKE REPORTS**. Settings > **AI reports** switches them off and on: off, neither the
schedule nor the button writes a report (nothing is sent to OpenAI), and the reports already written stay.
After updating the site, run `supabase/ai-reports.sql` again and redeploy the `ai-report` function.

To try it with made-up data: `supabase/ai-test-data.sql` (three test branches with planted problems), and
`supabase/remove-ai-test-data.sql` to remove them. What a good report should find: `supabase/ai-report-prompt.md`.

## Dashboard speed
The browser never downloads every review. The database (`supabase/dashboard.sql`) adds up, searches, filters,
sorts and counts, and sends only the totals and the rows on screen:
- Overview, Branches, the branch picker, the sidebar badge: `dashboard_stats()` (this period and the one before).
- Reviews: `dashboard_reviews()` (totals, star counts, days) and `dashboard_review_rows()` (one page; exports read
  every match 1,000 at a time, only when you export).
- Follow-up: `dashboard_followup()` (low ratings, contacted, weakest service, days); each day's people load as
  you scroll to them.
- Customers: `dashboard_customers()` (one customer per phone number, search, Happy / Unhappy, one page at a time).

The browser keeps what it loaded (`src/admin/dashboard/lib/queryCache.js`): a tab opened before shows at once and
refreshes quietly; a new review refreshes what's on screen; signing out or another account clears it.

**Set up:** a new project runs `supabase/dashboard.sql` (step 3 above). **A project set up before December 2026:**
run `supabase/upgrade-fast-dashboard.sql` once in the SQL Editor (safe to run again, changes no data). Until it
has run, the dashboard shows a message asking for it.

The Calendar still counts a month itself (`src/admin/dashboard/lib/summary.js`) on a database without
`dashboard_stats`; the two count the same way: change one, change the other.

## Security
What protects the site, and the few things to switch on per project.

**Built in (nothing to do):**
- The database decides who sees and changes what (`schema.sql`, `roles.sql`). Customers can only add a rating;
  after that nobody can change its stars, comment, contact details, branch or time. Dashboards may only tick
  "contacted", and only admins delete. Ratings are limited per phone and per branch (counted one at a time,
  so a burst sent at the same moment can't slip past), and the database refuses a phone number that isn't one.
- The login says only "Wrong email or password", whatever was wrong, so it never reveals which emails have an
  account. After **5 wrong passwords in a row** it waits **1 minute** (counted in that browser, so reloading
  doesn't reset it; `src/admin/login/loginLock.js`). Supabase Auth adds its own limits on the server.
- The built site carries a **Content Security Policy** (`vite.config.js`): the browser runs only the site's own
  scripts and talks only to its own Supabase project and the web fonts. Injected scripts are refused.
- The site refuses to run inside another website's frame (clickjacking).
- Exports are safe to open: the CSV neutralises spreadsheet formulas typed into comments or names, and the PDF
  report shows all review text as plain text.
- New passwords need at least 12 characters (Settings and the server function).

**Per project (Supabase dashboard):**
- Re-run `supabase/schema.sql` in the SQL Editor after updating the site, so the newest database rules apply.
- **Authentication → Sign In / Providers**: keep **Allow new users to sign up** off (set-up step 6).
- **Authentication → Sessions**: keep the access token (JWT) expiry at **900** seconds (set-up step 7).
- **Authentication → Sign In / Providers → Email**: set **Minimum password length** to 12, and turn on
  **Prevent use of leaked passwords** if the plan has it.

**Per host:** the build writes `dist/_headers`, which Netlify and Cloudflare Pages read automatically to send the
same policy as real headers, plus `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff` and
`X-Frame-Options: DENY`. On another host (Vercel, nginx, Apache…) copy those lines from `dist/_headers` into its
headers settings. GitHub Pages can't send headers; the built-in protections above still apply there.

## How long reviews are kept
Reviews are kept for **1 year**: every night the database deletes the ones older than that, so it always holds
the last 12 months (one day drops off as a new one comes in). Admins can change this in Settings > **Data** >
**Keep reviews**: 6 months, 1 year, 2 years, 3 years or Forever. Before saving, the card shows how many reviews
the next night would delete and offers them as a CSV download. It also shows when the last clean-up ran.

The nightly run is at the end of `supabase/schema.sql` and uses Supabase's scheduler (the **pg_cron**
extension), which that file switches on. If Settings says the clean-up isn't running, turn on pg_cron in
**Database → Extensions** and run `schema.sql` again. The choice is saved in `site_settings` as "retention";
the choices are in `src/core/retention.js` (keep them in step with `kept_months()` in `schema.sql`).

## Keeping Supabase awake (free plan)
Supabase pauses a free project after about a week without requests (the rating page then stops working until
it is restored in the Supabase dashboard). `.github/workflows/keep-awake.yml` prevents that: every 3 days
GitHub reads one setting from the database (it can't change anything). Set it up once: on GitHub, open
**Settings → Secrets and variables → Actions** and add two repository secrets, `SUPABASE_URL` and
`SUPABASE_ANON_KEY` (the same values as in `.env`). Then **Actions → Keep Supabase awake → Run workflow** to try
it. If it ever fails, GitHub emails you. In a public repository GitHub switches scheduled jobs off after 60 days
without commits (it emails first; one click turns it back on); a private repository doesn't have that limit.

## Trying it with test data
To see the dashboard, Follow-up, exports and Settings with a realistic amount of data, run
`supabase/test-data.sql` in the SQL Editor: it adds 10000 made-up reviews over the last 90 days on every open
branch. `supabase/remove-test-data.sql` deletes exactly those afterwards and never a real customer's review (they
carry a hidden test device id). Don't use Settings > Clear Data for that: it deletes by date, real reviews included.

## Folder map
```
index.html                     page shell (title, favicon and fonts filled in from brand.js by vite.config.js)
public/brands/<id>/            each company's favicon / logo
supabase/schema.sql            branches and reviews tables, live-dashboard switch, spam limits, reviews-page
                               numbers (public_reviews_summary), nightly clean-up
supabase/roles.sql             admin / owner / branch roles: set_user_role(), who may see what, the sign-in hook
supabase/functions/admin-accounts/  server function: create logins, new passwords, remove accounts (admins)
supabase/dashboard.sql         the dashboard's totals and lists (stats, reviews, follow-up, customers), worked out by the database
supabase/upgrade-fast-dashboard.sql  for a project set up before December 2026: the fast dashboard in one run
supabase/ai-reports.sql        AI reports: the numbers (ai_report_stats), the saved reports, the schedule
supabase/functions/ai-report/  server function: writes the AI reports with OpenAI
supabase/test-data.sql         adds 10000 made-up reviews to try things out; remove-test-data.sql deletes exactly those
.env.example                   Supabase URL + key template (copy to .env)
.github/workflows/keep-awake.yml  every 3 days: one read, so a free Supabase project isn't paused
src/
  main.jsx, App.jsx            start-up and the rating page vs owner area switch
  config/
    brand.js                   company name, subtitle, title, logo, favicon, fonts   <- per company
    questions.js               the rating questions                                  <- per company
    palette.css                colours and fonts                                     <- per company
    language.js                EN / AR switch: the form's words in both languages
    settings.js                low-rating limit (2 stars), country code (961), ratings per hour, effect themes
    pages/                     the reviews page: starting words, text limits
    README.md                  what each config file is for
  errors/                      every error message shown on the site (messages.js, by page) and the checks that
                               tell which error it was (database.js: setup missing / not allowed / spam limits;
                               login.js: sign-in failures)
  core/                        no screens: talks to Supabase and formats data
    supabase.js, env.js        the connection (from .env)
    auth.js                    sign in / out and the account's role (the only file using Supabase Auth)
    routes.js                  the page addresses (/#/reviews, /#/login, /#/dashboard…, /#/settings)
                               and old-link forwarding
    reviews.js                 every read / change of the reviews table
    aiReports.js               reading the AI reports, asking the server to write new ones
    pages.js                   the reviews page settings (config/pages defaults + what Settings saved)
    branches.js, accounts.js   the branches table; listing / labelling / creating accounts (admins)
    siteSettings.js            the site_settings table (question wording, falling effect), read before the page shows
    questions.js, effect.js    the questions and the effects in use (config + what Settings saved)
    format.js, publicUrl.js, useHashRoute.js
  ui/                          building blocks used by every screen
    AppBar (company header + branch name), Card, Divider, Icon, StarRow, Splash (+ Splash.css),
    ErrorBoundary (the "Something went wrong · RELOAD" screen instead of a blank page)
    styles/                    base.css (background, buttons, inputs, header), animations.css, card.css (rate + login look)
  customer/                    what customers see at "/" and "/#/reviews"
    RatePage + RatePage.css, ReviewsPage + ReviewsPage.css
    components/                RateCard (the card + its lines), Questions, WhyBox ("What was wrong?" dropdown,
                               with "Other"), OrderBox ("What was your order?"), CommentBox, CharLimit ("Max N characters" once a box is
                               full), ContactBox (name and phone), ThankYou, RateLimited, BranchUnavailable
    lib/                       submitReview.js, publicReviews.js, device.js (spam protection), branch.js (?branch= lookup), rest.js
  effects/                     the falling effect: FallingLayer (+ .css), themes.js, icons/ (downloaded only when on);
                               the background lines: LineArt (+ .css), lines.js
  admin/                       the owner area at "/#/login", "/#/dashboard", "/#/settings" (downloaded only when opened)
    AdminArea.jsx              sign-in + role check, then picks the page
    shell/                     shared by dashboard and settings: Sidebar (the menu; which tabs each role gets),
                               useSidebar, admin.css (card, header, buttons, panels, light theme), useAdminTheme.js (sun / moon switch), Modal (popup), useBranches
    exports/                   csv.js, pdf.js
    login/                     LoginPage (+ LoginPage.css), NoAccess (signed in without a role)
    settings/                  admin-only SettingsPage + Settings.css: the sidebar becomes Settings' menu (Store, Rating page,
                               Customer pages, System; DASHBOARD goes back), one section per address
      sections/                one file per tab: BranchesSection, AccountsSection, QuestionsSection,
                               EffectsSection, ReviewsPageSection,
                               KeepDataSection + ClearDataSection (the Data tab)
      components/              BranchCard, BranchDialogs (new-branch steps, rename, close), AccountDialogs,
                               AccountRow, QrCode, Fields, CopyButton, Notice, SetupNotices, SectionHead, Toast,
                               PageLinks, SaveBar, Switch
      lib/                     helpers.js (links, link names, passwords, copy), qr.js (QR code + printable PNG),
                               useQuestionDraft.js, useEffectDraft.js, usePageDraft.js (unsaved changes kept while switching tabs)
    dashboard/                 Dashboard + Dashboard.css
      components/              Toolbar (theme, branch, time), ThemeToggle (circle reveal), TimeFilter, MiniCalendar,
                               BranchFilter, KpiCards, StatBoxes (the boxes on top of Reviews / Branches),
                               Satisfaction, LatestComments, FollowUpCard, BranchCompare, BackToTop, Skeleton
        charts/                RatingTrend (overall / by service), SpreadBars
      hooks/                   useReviews, usePreviousPeriod (the period before, for ▲ / ▼), useCountUp,
                               useMedia, useBranchChoice, useDelayed, useScrollState
      lib/                     timeFilter.js, stats.js (changes, daily buckets, moods), branchLabel.js
      tabs/                    one folder per tab:
        overview/              KPIs, rating trend, satisfaction, latest comments (live), spread, follow-up
                               card; Overview.css also holds the shared pills and moods and the compare table
                               the BRANCHES tab shows
        reviews/               boxes, search, question / stars / comment filters, EXPORT CSV / PDF, rows split by
                               day (newest open, older days folded), pages
        followup/              FollowUpTab (called-back ring, rows by day), FollowUpPanel (side panel),
                               FollowUpDetails (phone popup), FollowUp.css
        calendar/              CalendarTab (month tiles, day cards), DayDetails (side panel and phone popup), Calendar.css
        branches/              BranchesTab (owners and admins: boxes, a card per branch, the compare table)
        ai/                    AiReportsTab (every account, see "AI reports": pick kind / branch / period, MAKE REPORTS,
                               PRINT / PDF), ReportSheet (one report as an A4 page), AiReports.css
```

Import rules: `customer/` and `admin/` never import from each other, and inside `admin/` the `dashboard/` and
`settings/` folders don't either; whatever both need lives in `shell/`, `exports/`, `core/`, `ui/` or `effects/`. When
Settings deletes reviews, `core/reviews.js` tells anyone listening (the calendar empties its cache).

## Where to change things
- Branding, questions, colours: the three files in "Set up a new company".
- When the line under name and phone asks to make it right, "What was wrong?" shows, and a rating goes to Follow-up: `LOW_RATING_MAX` in
  `src/config/settings.js`.
- Branches, their QR codes and logins: the Settings page (no code changes).
- Question wording, order, icons, required / optional, "What was wrong?" choices: Settings > Questions (no code
  changes).
- The reviews page (on / off, wording, badges, picked comments): Settings > Reviews page (no code changes).
- What the AI reports say and how: the instructions at the top of `supabase/functions/ai-report/index.ts`.
- The background lines and falling effect on the rating page: Settings > Effects (no code changes); the line
  designs: `src/effects/lines.js`; the falling themes: `src/effects/themes.js`.
- A page's layout: the `.css` file next to that page (colours stay in `palette.css`).
