# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Any other AI tool: read this whole file before changing anything. Ignore `../CLAUDE.md` (in Downloads): it is the brief of
another project (Mizan, a Flutter POS).

**Keep this file up to date.** Every change is written here before its commit: features, places, rules, decisions, and what
the owner liked, turned down or wants next. Correct a line rather than adding one; stay under 40,000 characters. What the owner does by hand goes in README.md.

## What this is

- **Rately: customer ratings for many shops.** Guests scan a QR code and rate their visit (star questions plus optional
  boxes). Each shop's owner and branch managers read the results in its dashboard, follow up low ratings and get AI
  reports. The owner of this project runs every shop from the super admin. BLEND Drive-Thru Coffee is shop #1.
- **Three sites in one repository:**

  | Folder | Address | What it is |
  |---|---|---|
  | `src/` + `tenants/` | `<slug>.rately.com` | the shops' own site: rating page, reviews page, dashboard, Settings |
  | `superadmin/` | `admin.rately.com` | every shop and everything about it |
  | `marketing/` | `rately.com` | the website that sells Rately |
- **Stack.** React 18 + Vite 6 in plain JavaScript/JSX (no TypeScript in the sites). One Supabase project for all shops
  provides Postgres with row-level security, Auth, Realtime, Storage (logos) and Edge Functions (Deno/TypeScript). The only
  other dependency is `qrcode-generator`. No router, state library, CSS framework or UI kit: keep it that way.
- **Git branches.** `saas` is this version. `main` is the finished single-shop BLEND site (tag `v1-single-shop`), the one
  BLEND's customers use until BLEND moves to Rately. Don't switch branches without telling the owner first.
- **README.md** is the owner's guide: running the sites, setting up, SQL files, super admin, roles, hosting, folder map. `tenants/README.md`: a shop's own design. `marketing/README.md`: the
  website.

## Commands

```
npm install
npm run dev               # the shop in VITE_SHOP (.env), dev server
npm run dev:admin         # the super admin, dev server
npm run dev:marketing     # Rately's website, dev server
npm run build             # every shop folder, the template and the super admin, into dist/<folder>/
npm run build blend       # only one of them (npm run build admin: the super admin)
npm run build:marketing   # Rately's website, into marketing/dist/
npm run preview           # serve the built dist/<VITE_SHOP>/
npm run new-shop <slug>   # a design folder for a shop: copies tenants/_template/ to tenants/<slug>/
```

- **The three dev servers can run side by side** (5173, 5174, 5175): each site has its own `cacheDir`. Sharing one
  leaves blank pages, so never run two shops from one folder.
- **No test suite, no linter** (no `npx eslint`). To check a change:
  - build the sites it touches (a file in `src/core/` or `src/effects/` is used by the super admin too);
  - open every screen you touched in English and Arabic, light and dark, at phone and desktop widths;
  - for the shops' site: with a shop that has its own folder (blend) and one that hasn't (`_template`), and with each role
    that can see the screen (owner, manager); for the super admin: with each level (full, billing, view).
- **`.env`** (template: `.env.example`) holds `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ROOT_DOMAIN` and
  `VITE_SHOP`. The values are built into the sites. They point at the **live** BLEND project, so never test against them.
  For a test build, use a test project, or a local Postgres and mock values in a scratch copy.
- **SQL is run only by the owner**, by hand, in the Supabase SQL Editor. Never run it yourself. Tell the owner which
  files to run, in what order, and what they should see. (A local Postgres is fine for tests.)

## Architecture (the parts that span several files)

### The shops' site (`src/`)

1. **Two apps in one bundle.** `src/App.jsx` routes by URL hash (`src/core/routes.js`, `src/core/useHashRoute.js`).
   - Customer pages: `/` (the rating page) and `/#/reviews`. Owner area (`src/admin/AdminArea.jsx`): `/#/login`,
     `/#/dashboard/<tab>` and `/#/settings/<section>`. `tidyRoute()` tidies unknown or old addresses.
   - Everything but the rating page loads only when it is opened.
2. **Which shop.** `core/shop.js` takes the slug from the address (`<slug>.<VITE_ROOT_DOMAIN>`, anywhere else `VITE_SHOP`),
   and `loadShop()` asks `shop_for_site()` for its id, name, status and saved settings in one request. `@shop/…` imports are
   the shop's folder: `tenants/<slug>/`, or `tenants/_template/` for a shop without one (`vite.config.js`;
   `import.meta.env.OWN_FOLDER` says which).
3. **Start-up order** (`src/main.jsx`): refuse to run inside another site's frame; `loadShop()` (3 s timeout, 10 s for a
   shop without a folder; a splash screen after 400 ms); the `apply…()` of every saved setting; render inside
   `ErrorBoundary`.
4. **Starting values vs saved settings.** A shop's folder is plain data: how it starts. What the super admin and the owner
   save wins. It is JSON in the `site_settings` table, one row per shop and key: `look`, `words`, `order_types`,
   `questions`, `fields`, `effect`, `reviews_page`, `retention`, `ai_reports`, `tables` and `floor:<branch id>`.
   - `src/core/*` merges the two and checks every saved value (`readLook`, `mergeQuestions`…). A missing or broken value
     falls back to the folder's instead of breaking a page. The super admin reads settings with the same functions
     (`superadmin/lib/start.js`).
5. **The look of a shop** (`core/look.js`: the six colours; `core/tones.js`: every colour of `palette.css` made from them;
   `core/siteLook.js`: puts them on the page).
   - A shop **without a folder** takes its colours from super admin, on every page.
   - A shop **with its own folder** has a rating page, reviews page and sign-in designed there: guests always see that
     design. The ready colour sets and colours saved in super admin change only its dashboard. Its name, lettering, small
     line and logo can be changed for both.
   - The **Dark / Light** switch (`mode`) shows either kind of design on its other side: the folder's own (`other` in
     `look.js`: `tenants/README.md`, step 4) or one worked out (`turned()`). Only in super admin, never for guests.
6. **Shared live lists.** `QUESTIONS` (`core/questions.js`), `FIELDS` (`core/fields.js`), `ORDER_TYPES`
   (`core/orderTypes.js`), `EFFECT` (`core/effect.js`), `PAGES` (`core/pages.js`), `BRAND` (`core/brand.js`) and `SHOP`
   (`core/shop.js`) are module-level objects that the start-up refills in place.
   - Read them while rendering, never at import time.
   - Import them from `core/`, never from `@shop/…` in a screen.
7. **One file per table or service** in `src/core/`. Screens never call `supabase` directly.
   - `reviews.js`: the reviews table, dashboard functions and Realtime (`onNewReview`).
   - `siteSettings.js`: the only file that reads and changes `site_settings` (each branch's floor: `floors.js`).
   - `auth.js`: the only file that uses Supabase Auth (the super admin's 6-digit codes too).
   - Data functions return `{ data, error }` and don't throw. Network calls have timeouts.
8. **The rating page stays small.** Customer code calls the REST API with plain `fetch` (`core/env.js`, `core/rest.js`,
   `core/shop.js`, `customer/lib/`) instead of loading supabase-js. Never import `core/supabase.js` or admin code into
   `src/customer/`. It runs on older phones too: no `Array.at()`, nothing that needs `:has()`.
9. **The database does the counting.** Dashboard numbers and lists come from the `dashboard_…` functions in
   `supabase/dashboard.sql`. They run as the person signed in, so the row rules decide what they count. Only totals and
   one page of rows leave it.
   - The Calendar counts a month itself (`admin/dashboard/lib/summary.js`) only when `dashboard_stats` is missing.
   - The super admin's numbers are in `migrations/006`, the AI reports' in `ai_report_stats()` (`migrations/002`).
   - All of them must count the same way: change one, change the others.
10. **Client cache** (`admin/dashboard/lib/queryCache.js`):
    - Results are kept by key (`stats|…`; the lists' keys are in `lib/listQueries.js`), so a tab opened before shows at
      once and refreshes quietly.
    - New reviews and a check every minute refresh what is on screen. They come on the shop's (or a manager's branch's)
      private Realtime channel (`migrations/009`): never `postgres_changes` (slow). Signing out clears the cache.
    - Instant on-screen changes go through `patch()` (see `patchContacted`, `useDashboardStats().adjust`).

### The super admin (`superadmin/`)

11. **Its own site**, English only, with its own look (`styles/`) and building blocks (`ui/`). From `src/` it uses only
    `core/`, `config/`, `effects/`, `floor/` and `errors/database.js`.
    - `lib/api.js` is the only file that talks to the server: `call("superadmin_…")` for the database, `ask("…")` for an
      Edge Function. `lib/data.js` names every question the pages ask; `lib/ask.js` keeps the answers by key, asks again
      every minute, and `refresh`es after a change.
    - `lib/sections.js`: every page and every part of a shop, who sees it, and its search words. `lib/route.js`: addresses.
      `lib/choices.js`: business types (with their starting questions), countries, ready colour sets, payment methods.
    - An editing page of a shop is a draft (`shop/draft.jsx`) saved with
      `superadmin_save(shop, part, changes, seen)`; if somebody else saved that part meanwhile, it asks first.
    - Pop-ups: `openPopup(<PayPopup shop={shop} />)` (`ui/Popup.jsx`).

### Security and the database

12. **Security lives in the database.** The interface only hides things for convenience.
    - Every row belongs to a shop. Row-level security uses `app_role()`, `app_shop()`, `app_branch()` and
      `can_see_branch()` (`migrations/001`). The role, shop and branch are in the account's `app_metadata`
      (`core/auth.js` reads the role); only the database and `admin-accounts` can change them.
    - **owner** sees every branch of their shop, plus Settings (Questions, Effects, Reviews page; Branches read-only).
      **branch** (shown as "Manager") sees its own branch's dashboard, without the Branches tab and without Settings. A
      shop has no other roles, and each login works only on its own shop's address.
    - **superadmin** works only on the super admin site, and has no direct way to the tables: everything goes through the
      `superadmin_*` functions (`migrations/004`–`007`). Each one checks the account, its level (`private.need()`: full,
      billing or view), the 6-digit code (`aal2`) and the device, and writes its line in the activity log
      (`private.note()`). What guests wrote never leaves those functions; phone numbers only with full control.
    - The sign-in hook `custom_access_token_hook` refuses accounts without a role and the logins of a suspended shop.
    - Customers can only insert a review. The `check_review_limits` trigger caps ratings per device and per branch per
      hour and refuses a shop that isn't open. Each review's id is made on the phone, so a retried send never makes a
      duplicate.
13. **Errors.**
    - Every error line people see on the shops' site is in `src/errors/messages.js`, and on the super admin in
      `superadmin/lib/errors.js`. Never write one inline. The `superadmin_*` functions raise plain sentences, which are
      shown as they are.
    - `errors/database.js` works out the kind of database error: `isMissingSetup`, `isNotAllowed`, or a limit code.
    - `ErrorBoundary.jsx` (each site has one) turns a crash into a RELOAD screen: never a blank page.
14. **An older database keeps working.** Code notices a missing table, column or function and carries on without it. For
    example, `submitReview` resends without `order_type` or `answers`, and Settings shows "Not ready yet". Keep this
    pattern whenever you add database parts: the site may be uploaded before the SQL has run.

## Feature map (where things live)

### The shops' site

| Feature | Front end (`src/`) | Database / server |
|---|---|---|
| Rating page `/` (`?branch=<code>&type=inhouse\|takeaway`, a table's `&table=<code>`) | `customer/RatePage.jsx` + `customer/components/` (WhyBox = "What was wrong?", ExtraBox = the shop's own boxes); `customer/lib/` | REST insert into `reviews`; `branch_for_rating()`; `check_review_limits` trigger |
| Questions and boxes | `tenants/<shop>/questions.js`, `fields.js`, `figures.js` (a small figure on each question's box, or `null`; its room: FIGURES in `RatePage.css`); `core/questions.js`, `core/fields.js`; Settings > Questions (`QuestionsSection`, `lib/useQuestionDraft.js`) | columns `speed`, `staff`, `coffee` + spare `q4`, `q5`; `reasons` and `answers` (jsonb); `order_details`, `comment`, `contact_name`, `contact_phone`; `clear_question_ratings()` |
| The page's words (under the name, by the phone box, button, thank-you) | `tenants/<shop>/language.js`, `core/words.js` | `site_settings` "words" |
| EN / AR | `tenants/<shop>/language.js`, `customer/lib/language.js`, `customer/components/LangSwitch`; `RATE_AR` in messages.js | — |
| Look: colours, lettering, name, logo, tab icon | `tenants/<shop>/look.js`, `palette.css`, `brand.js`; `core/look.js`, `tones.js`, `colours.js`, `siteLook.js`, `brand.js` | `site_settings` "look"; Storage bucket for logos |
| Effects (lines + falling pictures) | `effects/` (LineArt + `lines.js`; FallingLayer + `themes.js` + `icons/`), `core/effect.js`, `tenants/<shop>/effect.js` (one or two themes of its own: `brand`, `brand2`); Settings > Effects | `site_settings` "effect" |
| Reviews page `/#/reviews` | `customer/ReviewsPage.jsx`, `core/pages.js`, `config/pages/limits.js`, `tenants/<shop>/reviewsPage.js`; Settings > Reviews page | `public_reviews_summary()` (totals and picked comments only, never phone numbers) |
| Sign-in | `admin/login/` (`loginLock.js`: 5 wrong passwords, then 1 minute wait; one generic error; `NoAccess.jsx`); `core/usernames.js`, `core/keepSignedIn.js` | Supabase Auth + sign-in hook |
| Dashboard frame | `admin/dashboard/Dashboard.jsx`; `admin/shell/` (Sidebar with `TABS` and who sees each, admin.css, Pickers.css, Popover, SelectMenu, Modal, Toast, QrCode + `qr.js`, `links.js`, useAdminTheme, useBranches) | — |
| Dashboard tabs | `admin/dashboard/tabs/<tab>/`; shared parts in `dashboard/components/`, `hooks/`, `lib/` | `dashboard.sql` functions; `markContacted` |
| Live tables: a QR code on every table, which lights up on the shop's floor when its guests rate | `tabs/tables/`, `hooks/useTablesSetting.js` (fills `TABLES`, not the start-up), `core/tables.js`, `core/floors.js`; `floor/`: `floor.js` (what is on a floor, how ratings add up), `scene.js` (the four drawings), `editor/` (the drawing board, shared with super admin through props) | `migrations/008` (its top says what is kept where): `save_floor()`, `dashboard_tables()`, `table_for_rating()` |
| Customers + WhatsApp sending | `tabs/customers/` | `dashboard_customers()`, `dashboard_customer_visits()` |
| AI reports | `tabs/ai/`; `core/aiReports.js` | `ai_reports` table and who reads which (`migrations/002`) |
| Exports | `core/files.js` (blocks spreadsheet formulas), `admin/exports/csv.js`, `pdf.js` | — |
| Settings (owners only) | `admin/settings/SettingsPage.jsx` (`GROUPS`); `sections/`, `components/`, `lib/` (draft hooks) | RLS on `site_settings` |
| Branches: links and QR codes to look at | Settings > Branches (`BranchesSection`, `BranchCard`); `core/branches.js`, `core/qrCard.js`, `core/orderTypes.js` | `branches` table |
| Security policy and headers | `vite.config.js` (CSP meta tags + `_headers` in each built folder) | — |

### The super admin

| Feature | Front end (`superadmin/`) | Database / server (`…name()` = `superadmin_name()`) |
|---|---|---|
| Signing in: password, 6-digit code, backup codes, first QR code; own account | `signin/SignIn.jsx`, `lib/session.js`, `lib/me.js`, `pages/Account.jsx`, `popups/BackupCodes.jsx`, `NewPhone.jsx` | `…me()`, `…use_code()`, `…new_codes()`, `…forget_phone()` |
| Menu (inside a shop only icons), top bar, search (Ctrl K), night colours | `frame/`, `lib/sections.js` | — |
| Overview, Shops, what needs attention | `pages/Overview.jsx`, `Shops.jsx`, `Needs.jsx`; `lib/shops.js`, `lib/needs.js` | `…shops()`, `…months()` |
| A new shop (5 steps, kept when left) | `new/` | `…keep_shop()`, `…build_shop()`, `…go_live()` |
| One shop: its panel (`PANEL` in `lib/sections.js`), numbers, calendar | `shop/ShopPage.jsx`, `ShopPanel.jsx`, `Overview.jsx`, `Summary.jsx`, `Calendar.jsx` | `…shop()`, `…summary()`, `…days()` |
| Rating page: Look, Words, Questions, Effects, Reviews page, with a live preview | `shop/Look.jsx`, `lookParts.jsx`, `Words.jsx`, `Questions.jsx`, `Effects.jsx`, `ReviewsPageSettings.jsx`, `Preview.jsx`, `draft.jsx` | `…save()` |
| Branches, QR codes, one or two codes a branch, each branch's Telegram numbers | `shop/Branches.jsx`, `popups/Branch.jsx`, `Codes.jsx`; `lib/telegram.js` | `…add_branch()`, `…change_branch()`, `…delete_branch()`, `…branch_telegram()` |
| Tables: on or off, the design, each branch's floor, every table's QR code | `shop/Tables.jsx`, `EditFloor.jsx`, `popups/TableCodes.jsx`, `lib/exampleFloor.js` | `…save()`, `…floor()`, `…save_floor()` (`migrations/008`) |
| Logins (owners, managers) | `shop/Logins.jsx`, `popups/Login.jsx`, `popups/parts.jsx` | Edge Function `admin-accounts` |
| Payments, prices, reminders, receipts | `pages/Billing.jsx`, `shop/Billing.jsx`, `popups/Pay.jsx`, `Message.jsx`; `lib/messages.js` | `…record_payment()`, `…save_payment()`, `…payments()` |
| AI reports: make, try again, cost, on / off | `pages/AiUse.jsx`, `shop/Reports.jsx`, `popups/Report.jsx`; `lib/reports.js` | `…ai()`, `…ai_reports()`, `run_ai_reports()` (hourly; writes at 9:00 in each shop's zone); Edge Function `ai-report` (its instructions are at the top of `index.ts`; `supabase/ai-report-prompt.md` says what a good report finds) |
| Telegram alerts (low ratings), test alert | `shop/Alerts.jsx`, `lib/telegram.js` | `migrations/003` (sends with pg_net after each insert; settings in schema `private`), `…alerts()`, `…test_alert()`; `supabase/telegram-webhook/index.ts` (links a group, "/id", "Mark as contacted") |
| Suspend, delete, details | `shop/Details.jsx` | `…set_status()`, `…delete_shop()`, `…restore_shop()` |
| Keeping and clearing reviews, exporting a shop | `shop/Data.jsx`, `lib/exports.js`; `src/core/retention.js`, `zip.js` | `kept_months()`, `delete_old_reviews()` (every night), `…clear_reviews()`, `…review_rows()` |
| Backups, restoring one shop | `pages/Database.jsx`, `popups/Restore.jsx` | `migrations/007`: `…back_up()`, `…backups()`, `…restore()` |
| Customers of every shop | `pages/Customers.jsx`, `popups/Customer.jsx` | `…customers()`, `…customer()` |
| System health | `pages/Health.jsx`, `lib/services.js` | `…health()`; `private.read_answers()` (every 5 minutes: did Telegram and the AI take what was sent) |
| Activity log | `pages/Activity.jsx`, `lib/log.js`, `ui/Story.jsx` | `…log()`; written by `private.note()` and triggers in `migrations/005` |
| Admins, their levels and devices | `pages/Admins.jsx`, `popups/Admin.jsx`, `Roles.jsx` | `…admins()`, `…sessions()`, `…set_idle()`; Edge Function `admin-accounts` |

### Around them

- **`supabase/`.** A new database runs `schema.sql`, `roles.sql`, `dashboard.sql`, then `migrations/001` to `009`.
  `dashboard.sql` can be run again at any time. `schema.sql`, `roles.sql`, `upgrade-fast-dashboard.sql`, `ai-reports.sql`
  and `telegram.sql` belong to a single-shop database and refuse to run on one with shops (their rules would show one
  shop's reviews to every owner).
- **`deploy/nginx.conf.example`**: which address serves which `dist/` folder. **`.github/workflows/keep-awake.yml`** keeps
  a free Supabase project from being paused.
- **Test data:** `supabase/test-data.sql` (every row has a hidden test device id), removed by `remove-test-data.sql`. For a
  test project only.

## How to add or change things without breaking others

- **Something the super admin configures** stays out of the shop's Settings (only Questions, Effects, Reviews page).
- **A Settings section of the shops' site:** a component in `settings/sections/`, a line in `GROUPS` and one in the page
  body (`SettingsPage.jsx`), an address in `SETTINGS_ROUTES` (`core/routes.js`), and in the rules of `site_settings`
  (`migrations/005`) that owners may write it.
- **A dashboard tab:** its address in `TAB_ROUTES` (`core/routes.js`), a row in `TABS` with the roles that see it
  (`admin/shell/Sidebar.jsx`), and a folder in `dashboard/tabs/`, rendered from `Dashboard.jsx`. Load its data with a
  database function and a `queryCache` key.
- **A page or a part of a shop in the super admin:**
  - a row in `MENU` or `SECTIONS` + `PANEL` (`lib/sections.js`), with who sees it; a shop's part starts with `<PartHead>`;
  - the component, listed in `App.jsx` or `shop/ShopPage.jsx`;
  - its question in `lib/data.js`, and a `superadmin_*` function that starts with `private.need(…)`, is granted to
    `authenticated` only, and calls `private.note(…)` when it changes something.
- **A saved setting:**
  - a `read…()` check with defaults in `src/core/`, and the starting value in every folder of `tenants/`;
  - if a page needs it at start-up: its key in `shop_for_site()` (`migrations/005`) and an `apply…()` in `src/main.jsx`;
  - in the super admin: its key in `superadmin_save()`, its words for the activity log in `private.change_text()` (both in
    `migrations/005`), `lib/start.js`, and an editing page with `shop/draft.jsx`;
  - if owners change it too: `core/siteSettings.js` and a draft hook like `lib/useEffectDraft.js`, added to the
    "leave without saving?" check in `SettingsPage.jsx`.
- **A question in code:** all shops share the columns `speed`, `staff` and `coffee`, so a folder's `questions.js` uses only
  those three keys (the build stops otherwise). Never reuse a key for a question that now means something else. Up to 2 more
  questions need no code at all: they go in `q4` and `q5` from the Questions page.
- **A shop's own design:** follow the steps in `tenants/README.md`. Build that shop **and** the super admin, which shows
  the design too. The layout is the same for every shop.
- **Every edit of a shop's rating or reviews page must show in super admin in the same round** (the owner's rule): its
  small phone is a separate drawing (`shop/Preview.jsx`, `styles/phone.css`; the folder's files: `lib/start.js`).
- **A column in `reviews`:** update every one of these:
  - `alter table … add column if not exists` in the migration that uses it;
  - the insert (`RatePage.jsx` / `submitReview.js`, with a fallback for databases that don't have the column yet);
  - the functions in `dashboard.sql` that list columns;
  - `csv.js` and `pdf.js`; `superadmin_review_rows()` and `lib/exports.js` in the super admin;
  - `private.telegram_message()` in `migrations/003`;
  - `ai_report_stats()` in `migrations/002` if the AI reports should use it.
- **An order type:** the two keys `inhouse` and `takeaway` are fixed (a check in the database); a shop renames them, or
  uses one code, in super admin > Branches.
- **A falling theme:** a shop's own is `EFFECT` or `EFFECT_2` in its `effect.js` (no picture `id` may be in both). One for
  every shop goes in `THEMES` (`effects/themes.js`) and `EFFECT_THEMES` (`config/settings.js`), with its name in
  `private.change_text()` (`migrations/005`).
- **A floor design:** `DESIGNS` (`core/tables.js`), `DRAW` (`floor/scene.js`) and its name in `private.change_text()`
  (`migrations/005`). A new thing on the floor: `floor/floor.js`, `TOOLS` (`floor/editor/FloorEditor.jsx`) and all four drawings. One
  floor at a time on a page (fixed ids). Outdoor things have `y` < 0 (`floor.out`, `isOut()`); `tablesOf()` leaves out
  hidden ones.
- **An icon:** add a path to `PATHS` in `ui/Icon.jsx` (24×24 grid, thin stroke, takes the text colour); the super admin has
  its own `superadmin/ui/Icon.jsx`. If questions may use it, add it to `QUESTION_ICONS` too.
- **A colour:** add a variable in `palette.css` of every folder in `tenants/`, with a `--light-*` twin if the dashboard uses
  it, and make it in `core/tones.js` for the shops coloured from super admin. Stylesheets use `var(--…)`, and `color-mix()`
  for tints. No raw hex codes in component CSS, except the drawings' own materials in `floor/scene.css`.
- **SQL:**
  - edit the file that owns the object; the owner then runs that file again, and every later one in order;
  - keep files safe to run again (`create or replace`, `if not exists`, `drop … if exists`), each in one transaction;
  - keep `upgrade-fast-dashboard.sql` in step with the `dashboard.sql` and `roles.sql` objects it copies;
  - a function that isn't for everybody: `revoke all … from public, anon`, then grant what is needed. Tables the browser
    must never see go in schema `private`.
- **An Edge Function:** the owner pastes the changed file into Supabase again ("Verify JWT" stays off: each checks its
  caller itself).
- **Numbers that must match in two places:**

  | In the code | In SQL / the server |
  |---|---|
  | `RATINGS_PER_HOUR`, `BRANCH_RATINGS_PER_HOUR` (`config/settings.js`) | `check_review_limits()` in `schema.sql` and `migrations/001` |
  | `LOW_RATING_MAX` (`config/settings.js`) | `low` in `migrations/006`, `low_max` in `002`, `max_stars`' default in `003` |
  | `KEEP_CHOICES` (`core/retention.js`) | `kept_months()` in `migrations/001` |
  | `REASON_MAX`, `ORDER_MAX` (`core/questions.js`), `ANSWER_MAX` (`core/fields.js`) | the checks in `schema.sql` |
  | `ITEMS_MAX`, `titleOf()` (`floor/floor.js`) | `private.store_floor()`, `table_title()` in `migrations/008` |
  | `MIN_PASSWORD` (`superadmin/pages/Account.jsx`) | `supabase/functions/admin-accounts/index.ts` |
- **Watch out for these:**
  - **Import boundaries.** `customer/` and `admin/` don't import from each other, except `customer/components/RateCard.jsx`,
    `Unavailable.jsx` and `customer/lib/publicReviews.js`. Inside `admin/`, `dashboard/` and `settings/` never import from
    each other. Shared code lives in `admin/shell/`, `admin/exports/`, `core/`, `ui/`, `effects/` and `floor/`.
  - **Page zoom.** Desktop pages (1024 px and wider) are drawn at 90% zoom (`ui/styles/base.css`). Full heights use
    `calc(100vh / var(--page-zoom))`. Code that positions things from screen coordinates reads `ui/zoom.js` (the super
    admin has its own).
  - **Long and Arabic names.** A shop's name can be 40 letters or in Arabic: use `nameProps()` / `langOf()`
    (`core/look.js`) wherever it is shown large.
  - **`scrollIntoView()` in an effect** returns a promise in newer browsers: write `void` in front, or React takes it for a
    clean-up function and crashes.
  - **`$$` in SQL.** JavaScript's `replace(a, "text")` turns `$$` into `$` ("syntax error at or near $" in the SQL Editor):
    write `replace(a, () => text)`.
  - **Line ends.** Older files have Windows line ends: keep each file as it is.
  - **Scratch copies.** `node_modules` in one may be a junction to the real one: never `rm -rf` it.

## Code style (match the code around you)

- Function components and hooks, ES modules, double quotes, semicolons, 2-space indent.
- Each file starts with a short capitalised summary line, like `// SITE SETTINGS: the only file that …`.
- Comments explain *why* in plain English and name the other files that must stay in step.
- No new dependencies without asking.
- In `src/`, each page or feature has its own CSS file next to it. Class names are short and start with the area: `side-*`
  sidebar, `set-*` Settings, `q-*` questions, `dash-*` dashboard, `tbl-*` tables, `sk-*` skeletons, `tbtn` buttons,
  `panel` cards. In `superadmin/`, the style sheets are together in `styles/`, one per kind of thing (forms, tables,
  pop-ups, figures…).
- Respect `prefers-reduced-motion`.
- The shops' owner area has its buttons and menu items in capitals (SAVE CHANGES, OVERVIEW). The super admin has them in
  sentence case (Save changes, Record a payment). All other text is plain English in sentence case, with no jargon.
- Accessibility: every control has a label, tab lists use `role="tab"` with arrow keys, and focus is always visible.

## The owner's taste in UI/UX (from their choices so far)

- **Overall feel.** High-end, classy, clean, professional. Never "basic" or like a default AI design. Classic buttons.
- **BLEND's look** (keep this palette unless the owner asks otherwise):
  - warm near-black surfaces;
  - gold accents (`--accent #E0BC62`, `--accent-soft #c2a47a`) and cream text;
  - a light theme of warm sand and cream, never plain white ("too white" was rejected);
  - fonts: Montserrat for text, Courier Prime for the brand name, Allura for the script line "Your opinion matters!",
    Cairo for Arabic;
  - the drawn black and white couple with BLEND cups, small: a different figure on each question, clear of the slogan and
    the stars, without making the page longer (large ones were dropped). The "Black & white" falling theme matches.
- **Each shop's rating page** gets its own design, coded by hand in its folder: the shop's colours, fonts, logo and
  pictures in BLEND's structure (one rounded, bordered card: logo, small line, "Your opinion matters!", each question in a
  row with its own border, the boxes, the button). One creative idea around the card; no over-design or event looks.
  Falling pictures of the shop's own things are a favourite.
- **The super admin.** A calm, professional administration look in espresso and warm sand: compact, no big boxes, scales
  or drawings. A shop has its own panel, every part one click away: tabs in tabs were "messy", a very plain design "worse".
  Its sign-in: the card in the middle, Rately's star in thin lines all around it (not a side panel).
- **Decoration.** Fine gold line art (arches). Thin, fine line icons (common icon sets were turned down). Comment avatars
  are a person icon without the black arc over the head.
- **Motion.** Subtle and purposeful: numbers count up once, slowly; a soft shine on key figures; falling pictures at full
  opacity (snow, not snowflakes, no lanterns in the Ramadan & Eid theme). Never spinning, double rings, confetti or
  a thank-you burst.
- **Loading and updates.** Skeletons, not "Loading…" text or progress lines. Lists update live, without refresh buttons.
- **Layout.** Compact rows and little scrolling. A sidebar that folds to an icon strip with tooltips. Live previews at the
  top, with the choices underneath. Long lists split by day: today open, older days folded. Side panels can be hidden.
  Details open in a pop-up. No tick boxes showing all the time: a button turns them on (SEND MESSAGE on Customers).
- **Controls.** Custom dropdowns: one choice, closes on pick, opens upward when there's no room below. No helper lines
  ("Pick one") or explanations the owner didn't ask for.
- **Rating page.** Star questions come first; name and phone appear only after the last one, without "(optional)". The phone box starts with
  the shop's country code (961 for Lebanon) and takes numbers only. Two stars or fewer opens "What was wrong?", whose last
  choice, "Other", jumps to "Tell us more". Character limits show only once they are reached. The EN | AR pill sits in the
  card's top-right corner. Only the form translates; the title and subtitle stay as they are.
- **Live tables.** They stand on the screen as they do in the shop. Loved: Lamps (for restaurants) and Café lamps (for
  coffee shops), with their Day / Sunset / Night switch. The others: Plan and Model. The outdoor area is
  behind the wall in the same picture, with the same lamps as indoors (umbrellas, lanterns: dropped).
- **Reviews page.** Picked comments get a random fond name (BLEND: "Blend Lover", "Blend's Addict"…), never "guest".
  The page shows "Earned by our guests" badges with count-up numbers.

## How the owner works (follow this)

- **Suggest first.** Anything bigger than a small fix: explain the plan and wait for "do it". On "tell me before" or
  "answer first", change nothing.
- **Design work goes through mock-ups first.** Usually 3 different options in an artifact, one piece early. The owner
  picks one, asks for edits on copies, then says "apply it in our project". Never change an approved design without asking.
  - When they point at an earlier version, copy its layout and spacing as they are, without a new idea on top. Other
    sites are only inspiration: never their texts, logos or pictures.
  - What they turned down or removed doesn't come back.
- **Fix "in a private professional way".** The smallest change that solves the problem: no extra functions, options
  or code. Reliability first: no crashes or blank pages, even offline or slow.
- **Commit and push only when the owner says so.** Commit messages are one plain-English line naming what changed. Don't
  stage files otherwise. For an old version use `git archive` or `git show`, not `git stash`.
- **Supabase:**
  - no SQL runs, destructive calls or live-database tests by the AI;
  - sample or mock data never goes into the sites' code or the live database;
  - never clear test data with super admin's Clear reviews: it deletes real ones too.
- **Secrets.** Never commit `.env`, a secret or a customer's details: the repository on GitHub may be public. The Telegram
  bot token is pasted only into the SQL Editor, never saved in a file. OpenAI's key is only a secret of the Edge Function.
- **Don't re-run network downloads** without asking. **"stop"**: stop running tasks and wait.
- **The owner's messages** are fast and informal: ask one short question only if unclear.
  Reply in short, plain English.

## Design references

- **Kits and sites the owner likes:** magicui.design, shadcn/ui, reactbits.dev, Skiper UI; for the top of Rately's website,
  get.tattleapp.com (a centred promise, tilted cards on both sides); for its titles and price cards, valyou-lb.site, but never
  its long scrolling.
- **The falling-pictures idea:** blendbyferasnaffaa.com (falling autumn leaves).
- **Rately brand:**
  - the logo's colours: wine #7E0A21, maroon #3C0410, cream #FCF2E4;
  - slogan: "Better Insights Better Experiences.";
  - logo: a wine "R" with a four-point sparkle and a rounded "Rately" wordmark. Only a PNG so far.
- **Competitors reviewed:** none of the big ones is fully in Arabic. ValYou (Lebanon) has Arabic, prices, loyalty and tap (NFC) cards.

## Rately's website (`marketing/`)

- The page for rately.com, which sells Rately to **restaurants and coffee shops** (shops and services: one mention only): the
  owner's approved look D, in light. Never import between it and `src/`.
- Plain JSX, one folder per part in `marketing/src/sections/`. Every drawing is JSX in the palette's colours, never an image
  file. `marketing/README.md`: where to change things.
- **Size.** From 1180 px the page is 1516 wide and zooms with the window: `public/fit.js` sets `--window`,
  `styles/base.css` uses it. Below that: full size, one thing under the other.
- **The first screen's story** (`hero/Stage.css`, 9 s): a guest presses Send at once and the rating grows out of the laptop.
  `useLoop` restarts it. Never slower. On a laptop (1351 × 601) it is seen whole.
- **"Book a demo"** (`sections/demo/`): every such button leads to `#demo`, "Choose Standard / Pro" to `#demo-standard` /
  `#demo-pro`; the address opens and closes it. It sends to
  `supabase/functions/demo-request`, which writes to the owner's Telegram with the shared bot. Requests aren't stored.
- **The owner's taste here:**
  - each part is one big two-colour promise, one sentence and one picture: short words, real-looking screens, analytics
    and growth, for restaurants too, never coffee shops only;
  - cream and coffee colours, not the logo's wine, on one light background throughout (no dark band);
  - features are specialties, not steps, linked by a dotted path: the feature's name is the biggest text, details stay small;
    no boxes or rounded panels, no app logos, no blue or green, no long texts or scrolling;
  - "Powered by Atera-Dev", small and see-through, under the top bar's logo;
  - nothing above the headline. The words under it, and the last screen's headline, are the owner's own;
  - a problem is something in the drink or the shop that gets fixed, never one guest who gets a free coffee;
  - limited previews only. "Book a demo", not "Contact us". Table view management: only in Pro. Questions: text only.
- The four result numbers count up once from 0 (`config/results.js`): made up for now, the owner sets the real ones. Never
  invent testimonials, customers, results or prices.
- **Removed by the owner:** "Sign in", "Watch demo", every "Sample …" label, the studies' names and links, hotels, pictures on the
  packages, and anything that happens with the mouse on the logos.
- **Before it goes live:** the real percentages, both lines of `config/site.js`, and real
  customers' logos for the made-up ones (`logos.js`). Later: Arabic.

## Decisions and open questions (Rately)

- **Decisions already made:**
  - each shop has its own subdomain (`blend.rately.com`); only the owner creates shops, in super admin;
  - shop users are owner or manager only; there is no "open as shop" in super admin. They sign in with a username, kept
    as `<name>@<slug>.login` (`usernameOf()` shows it), and can stay signed in; super admins keep email + code;
  - one plan for every shop, priced per open branch (a shop can have its own price), monthly or yearly; payments are
    recorded by hand. A late payment counts from the old due date. A branch opened mid-period is charged from the next
    payment. No free trial;
  - a late payment warns only the super admin; a shop is suspended by hand;
  - a deleted shop is closed at once, can be restored for 30 days, then is erased. Cleared reviews and deleted branches can
    be restored for 14 days;
  - AI reports use the owner's OpenAI key. An owner with 2+ branches reads only the monthly report of the whole shop; each
    branch's weekly and monthly reports go to its manager;
  - one shared Telegram bot. A shop's linked group gets every branch's low ratings; each branch can have a person's user ID
    and a group's chat ID of its own;
  - no emails to shops: messages open in WhatsApp;
  - live tables: switched on, and given a design, only in super admin, which also draws each branch's floor; the owner and
    managers can change it (a manager their own branch's). Ratings of a table within 5 minutes are averaged; after 10 it is
    neutral again, or stays until new guests rate (each floor's choice);
  - no internet address rule for `admin.rately.com`;
  - Supabase's cloud is for testing: Rately will run on its own managed server, with Supabase's free software in Docker
    (never the paid cloud), starting empty. rately.com isn't bought yet;
  - later: a shop's own domain as a paid extra, and a "Powered by Rately" mark on the shops' pages (its look is open);
  - BLEND's old address must redirect to its new one, for the printed QR codes.
- **Next:** a Supabase test project, the real server, the next shops' rating pages.
- **Open questions** (ask the owner; don't decide alone):
  - Standard and Pro packages: which prices, and what is in each? Super admin knows one plan only.
  - Should the old `supabase/ai-reports.sql` and `telegram.sql` be deleted on `saas`?
  - ORIGINAL WORDING, for a shop without a folder, goes back to `_template`'s questions in its own Settings and to its
    business type's in super admin. Should Settings do that too?
