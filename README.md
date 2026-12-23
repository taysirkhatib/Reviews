# Rately: customer ratings for many shops (React + Vite + Supabase)

Rately gives every shop a rating page, a reviews page, an owner dashboard and Settings, all from one database and one
code base. Each shop has its own address, its own branches (each with its own QR codes and logins) and sees only its
own data. Only Rately (you, the super admin) creates shops and their logins.

| Address | What it is |
|---|---|
| `<slug>.rately.com` | a shop: the rating page (`?branch=<code>`, `?type=inhouse` / `takeaway`), `/#/reviews`, and behind the login `/#/dashboard`, `/#/settings` |
| `admin.rately.com` | the super admin: every shop, new shops, logins, payments (only you, with a 6-digit code) |
| `rately.com` | the marketing site (not in this project) |

**BLEND Drive-Thru Coffee** is shop #1 (`blend.rately.com`). The one-shop version it ran before stays on the git
branch `main` (tag `v1-single-shop`); Rately is on the branch `saas`.

## Setting up Rately (once)
Try everything on a **separate test project** first, never on BLEND's live project.

1. Create a Supabase project.
2. In the **SQL Editor**, run these files in this order, each as a whole:
   1. `supabase/schema.sql`, `supabase/roles.sql`, `supabase/dashboard.sql` (the rating site's tables and rules)
   2. `supabase/migrations/001_shops.sql` (many shops; makes shop #1, `blend`)
   3. `supabase/migrations/002_ai_reports_shops.sql`, `003_telegram_shops.sql`, `004_superadmin.sql`

   The migrations are safe to run again. Don't run the first three again after them (they would bring back the
   one-shop rules), nor `supabase/ai-reports.sql` and `supabase/telegram.sql`, which 002 and 003 replace. If a file says pg_cron or pg_net is missing, switch it on in **Database → Extensions** and run
   the file again.
3. **Authentication → Users → Add user → Create new user** for yourself, with **Auto Confirm User** ticked. Then, in
   the SQL Editor: `select public.set_user_role('you@example.com', 'superadmin');`
4. **Authentication → Hooks → Add hook → Customize Access Token (JWT) Claims** → Postgres → `public` →
   `custom_access_token_hook`, and enable it. Accounts without a role can then no longer sign in. Do this only after
   step 3, or it locks you out too.
5. **Authentication → Sign In / Providers**: turn **Allow new users to sign up** off. Under **Email**, set **Minimum
   password length** to 12 and turn on **Prevent use of leaked passwords** if the plan has it.
6. **Authentication → Sessions**: set the access token (JWT) expiry to **900** seconds. A removed role or account then
   loses access within 15 minutes; signed-in staff notice nothing.
7. **Authentication → Multi-Factor**: keep **TOTP (app authenticator)** on. The super admin signs in with a password
   and a 6-digit code (see "The super admin").
8. The three server functions (**Edge Functions → Deploy a new function → Via Editor**; in each one's settings switch
   **off** "Verify JWT" / "Enforce JWT verification": each checks its callers itself):
   - `admin-accounts`: paste `supabase/functions/admin-accounts/index.ts`. Creates logins, new passwords, removes
     accounts.
   - `ai-report`: paste `supabase/functions/ai-report/index.ts`. See "AI reports" for its secrets.
   - `telegram-webhook`: paste `supabase/telegram-webhook/index.ts`. See "Telegram alerts".
9. Copy `.env.example` to `.env`: the Project URL and anon / publishable key (**Project Settings → API Keys**), the
   main address (`VITE_ROOT_DOMAIN=rately.com`) and the shop to show on your computer (`VITE_SHOP=blend`). They are
   built into the sites: rebuild after changing them. The secret key never goes there.
10. `npm install`, `npm run build`, upload `dist/` and set up the web server (see "Building and hosting").

## Working on it
| Command | Does |
|---|---|
| `npm run dev` | the shop in `VITE_SHOP` (its look from `tenants/<slug>/`) at http://localhost:5173 |
| `npm run dev:admin` | the super admin at http://localhost:5173 |
| `npm run new-shop <slug>` | a look folder for a shop: copies `tenants/_template/` to `tenants/<slug>/` |
| `npm run build` | every shop folder, the template and the super admin into `dist/` (`npm run build blend`, `npm run build admin`: only those) |

## A new shop
1. **admin.rately.com → New shop**: its name, address (`olive` → `olive.rately.com`), business type (it starts with
   that type's questions), country and time zone. It is created **in setup**: it takes no ratings yet. It already has
   its main branch, which its plain address rates.
2. **Look:** until it has a folder it shows the neutral Rately look (`tenants/_template/`). Give it its own with
   `npm run new-shop olive`, its colours, name and logo in `tenants/olive/`, then `npm run build olive` and upload
   `dist/olive/` (`tenants/README.md`).
3. **Branches** and **Logins**: an owner login (every branch), and a login per branch manager if they want one. The
   password is made for you; **Copy** gives the sign-in address, email and password to send them. There are no
   emails: a forgotten password is a **New password** in super admin.
4. **Go live**: the date it has paid until. The shop turns active and takes ratings.

Later, on the shop's page in super admin: **Billing** records each payment by hand (cash, Whish, OMT, bank, card) and
moves its paid-until date; **Suspend** pauses its rating page and sign-in and keeps all its data (**Turn back on**
undoes it); **Features** switches AI reports and links its Telegram group; **Details** changes name, type, country,
time zone and your notes. **Open as shop** opens its Settings: you sign in there with your super admin account and code,
for what only its own Settings does (QR codes, closing or deleting a branch, Data).

## The super admin
`admin.rately.com` (English only, hidden from search engines) is for you alone:
- **Shops:** every shop with its branches, owners, ratings in the last 30 days and paid-until date; filters (active,
  payment due, in setup, suspended), search, totals, and "Needs you" (payments due, shops still in setup).
- **A shop's page**, **New shop**: as above.

**Signing in:** your email and password, then the 6-digit code from an authenticator app (Google Authenticator,
Microsoft Authenticator, 1Password…). The first time it shows a QR code to scan (or a key to type in). Without the
code the database shows a super admin nothing, on any address. An owner or branch account is refused here.

**A lost phone:** there are no recovery codes. In the SQL Editor:
```sql
delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'you@example.com');
```
The next sign-in shows a new QR code. Change your password too if the phone may be in someone else's hands.

## Accounts and roles
| Role | Sees |
|---|---|
| `superadmin` | every shop, one at a time (the one whose address is open, or picked in super admin); all of Settings |
| `owner` | every branch of their shop; Settings without Accounts, Data and AI reports, Branches to look at only |
| `branch` | one branch of their shop: its dashboard, without the Branches tab and Settings |

Logins are made in super admin. A role can also be set in the SQL Editor:
```sql
select public.set_user_role('owner@example.com',   'owner',  'olive');              -- every branch of olive
select public.set_user_role('manager@example.com', 'branch', 'olive', 'downtown');  -- one branch of olive
select public.set_user_role('old@example.com',     null);                          -- no access
```
Accounts without a role can't sign in ("This account has no access"). A role change applies at that person's next
sign-in, or within 15 minutes if they are signed in. A shop's staff sign in at `<slug>.rately.com/#/login` (or by
tapping the mark under the rating form twice), and only to their own shop.

The shop's pages: `/#/dashboard` with its tabs `/reviews`, `/follow-up`, `/calendar`, `/customers`, `/ai-reports`,
`/branches`; `/#/settings` with `/branches`, `/accounts`, `/questions`, `/effects`, `/reviews-page`, `/data`,
`/ai-reports` (`src/core/routes.js`). An address on its own opens nothing: the database checks every request.

## Branches
Every review belongs to a branch. A shop with one store keeps its main branch (renamed in Settings): the plain shop
address is its rating page. Another branch has a link name, e.g. `downtown`: `https://olive.rately.com/?branch=downtown`.

Each branch has two QR codes, one for **in-house** and one for **takeaway / delivery** orders (`?type=inhouse` /
`?type=takeaway`, `tenants/<slug>/orderTypes.js`). Customers see the same page from both; the dashboard shows which
one each review came from. **DOWNLOAD QR** (Settings → Branches) gives a print-ready image with the shop, branch and
order type.

Branches are added and renamed in super admin or in the shop's Settings (super admin), which also closes, reopens and
deletes them. A closed branch's QR code tells customers it isn't taking ratings; its reviews and logins stay.
**Delete branch** removes the branch and every review filed under it (it offers them as a CSV first and asks you to
type its name); the main branch, and a branch with logins, can't be deleted.

A **branch** login sees only its branch (the database enforces it). Owners get a branch picker (All branches / one
branch) and a BY BRANCH comparison on the Overview.

## Questions
A new shop starts with its business type's questions (super admin, `superadmin/lib/types.js`). In
**Settings → Questions** (owners and super admin) they are reworded in English and Arabic, given another icon,
reordered, made required or optional, and their **"What was wrong?"** choices edited. Saving shows it on every branch
at once; **ORIGINAL WORDING** goes back to the shop's folder (`tenants/<slug>/questions.js`).

**ADD QUESTION** adds up to 2 more rated questions (5 in all). They show everywhere the others do: the rating page,
dashboard, charts, exports, AI reports and Telegram. **DELETE** on an added question erases its ratings when you save
(it asks first); owners can only delete one nobody has rated yet.

All shops share the database's question columns: `speed`, `staff`, `coffee` (the third question, whatever it asks)
and the spare `q4`, `q5`. A shop's `questions.js` uses only the first three keys; the build stops otherwise.

**Name and phone.** Once a customer rates the last question, two optional boxes appear: their name and phone /
WhatsApp number. After a low rating (`LOW_RATING_MAX` ★ or less) the line under them asks to make it right, otherwise
it offers discounts (`tenants/<slug>/language.js`). They show in the Reviews table, Follow-up, the exports and the
Telegram alert.

**"What was wrong?"** opens under a question with choices rated `LOW_RATING_MAX` ★ or less; its last choice, "Other",
takes the customer to "Tell us more". "What was your order?" is an optional box on every rating. The boxes' wording:
`tenants/<slug>/fields.js`, and Settings.

## Effects: background lines and falling pictures
**Settings → Effects** (owners and super admin) decorates the shop's rating page on every branch.

**Background lines:** fine lines behind the rating card, in the palette's `--accent-soft`: **None**, **Classic**,
**Both corners**, **Sunrise**, **Frame**, **Double lines** or **Hanging**, and how strong (20% to 100%). The designs
are in `src/effects/lines.js`.

**Falling pictures:** pictures that fall gently over the rating form: **Off**, the shop's own theme
(`tenants/<slug>/effect.js`, e.g. BLEND's coffee beans and cups, each picture switched on or off), **Winter**,
**Autumn**, **Ramadan & Eid** or **Spring**, and how many: Subtle, Normal or Lively. A preview shows it before saving.

The pictures never block a tap, stop on the thank-you screen, pause in a background tab and calm down for visitors who
ask their phone for less motion. When the effect is off its code isn't downloaded. The shared themes are in
`src/effects/themes.js`, their pictures in `src/effects/icons/`.

## Reviews page
`/#/reviews`: one page per shop (every branch together). The average rating and how the stars split, "Earned by our
guests" (three badges counted from the real reviews), the comments the shop picks, and a button to rate a visit.
Nothing a customer wrote appears until it is picked in **Settings → Reviews page**, with the name shown with it (left
empty, one of the names in `tenants/<slug>/reviewsPage.js`, always the same for that comment). The numbers come from
`public_reviews_summary()`, which hands out only totals and the picked comments, never phone numbers. The page can be
switched off and reworded there; its link has a QR code and a print-ready card.

## AI reports
Reports in the dashboard's **AI REPORTS** tab, written by themselves at 9:00 in each shop's time zone:
- **Every Monday:** last week, for each branch.
- **On the 1st:** last month, for each branch and, with 2+ branches, an overview of the whole shop comparing them.

| Account | Sees |
|---|---|
| Branch manager | their branch's weekly and monthly reports |
| Owner, 2+ branches | the monthly shop overview |
| Owner, 1 branch | that branch's weekly and monthly reports |
| Super admin | everything |

One printable page each: what changed and where (day part, order type, weekday, branch), what guests praise and keep
asking for, and what to do this week. The database counts every number (`ai_report_stats()`) and only calls a change
a change when it is larger than chance; OpenAI only writes the words, and the server checks its quotes.

Set up once:
1. Deploy `ai-report` (set-up step 8).
2. **Edge Functions → Secrets**: `OPENAI_API_KEY` (Rately's key: it pays for every shop's reports). Optional:
   `OPENAI_MODEL` (default `gpt-6-luna`) and `OPENAI_EFFORT` (`low`, `medium`, `high`; default `medium`).
3. Open any shop as super admin and press **MAKE REPORTS** once in **AI REPORTS**. That tells the schedule where the
   function is; from then on the reports come by themselves.

They are switched off and on per shop in super admin (**Features**) or the shop's **Settings → AI reports**. Off, or
for a shop that isn't active, nothing is sent to OpenAI; reports already written stay. What a good report should
find: `supabase/ai-report-prompt.md`; how they are written: the top of `supabase/functions/ai-report/index.ts`.

## Telegram alerts
A rating with few stars sends a message to the shop's Telegram group, with **WhatsApp <name>** and **Mark as
contacted** under it. One Rately bot serves every shop.

Set up once:
1. Make the bot with @BotFather. In the SQL Editor (the token is a password: type it there, never in a file):
   `select public.telegram_set_bot('123456789:AAH...', 'RatelyBot');`
2. Deploy `telegram-webhook` (set-up step 8) and open its address in a browser once: it connects the bot.

Per shop, in super admin → **Features → Make a link code**: someone in the shop's group sends `/link CODE` there (a
code works once, for 24 hours). The bot answers "✅ Linked". Then choose from how many stars an alert goes out, or
switch it off. Everything is in `supabase/migrations/003_telegram_shops.sql`.

## Dashboard speed
The browser never downloads every review. The database (`supabase/dashboard.sql`) adds up, searches, filters, sorts
and counts, and sends only the totals and the rows on screen: `dashboard_stats()` (Overview, Branches, the picker),
`dashboard_reviews()` and `dashboard_review_rows()` (Reviews; exports read 1,000 at a time), `dashboard_followup()`,
`dashboard_customers()`. The browser keeps what it loaded (`src/admin/dashboard/lib/queryCache.js`); signing out or
another account clears it. The Calendar counts a month the same way in `src/admin/dashboard/lib/summary.js`: change
one, change the other.

## Security
**Built in:**
- The database decides who sees and changes what. Every row belongs to a shop and every request names its shop;
  staff see only their own shop, and a super admin only with the 6-digit code. Customers can only add a rating, and
  nobody can change its stars, comment, contact, branch or time afterwards. Ratings are limited per phone and per
  branch, and a shop in setup or suspended takes none.
- The login says only "Wrong email or password" and waits 1 minute after 5 wrong tries in a row
  (`src/admin/login/loginLock.js`); Supabase Auth adds its own limits.
- Every site carries a **Content Security Policy** (`vite.config.js`): only its own scripts, its Supabase project and
  the web fonts. Sites refuse to run inside another site's frame.
- Exports are safe to open: the CSV neutralises spreadsheet formulas, the PDF shows review text as plain text.
- New passwords need at least 12 characters.
- Server keys (Supabase's secret key, OpenAI's key, the Telegram token) are only in Supabase, never in the sites.

**Per project:** set-up steps 4 to 7 (sign-in hook, no sign-ups, password rules, 15-minute tokens, TOTP).

## How long reviews are kept
Each shop keeps its reviews for **1 year** by default: every night the database deletes older ones. The super admin
changes it per shop in **Settings → Data → Keep reviews** (6 months to Forever); the card shows how many the next night
would delete and offers them as a CSV first. The nightly run uses pg_cron (`kept_months()` and
`delete_old_reviews()` in `001_shops.sql`; the choices in `src/core/retention.js`).

## Building and hosting
`npm run build` makes one complete site per folder in `dist/`:
- `dist/admin/` for `admin.rately.com`
- `dist/<slug>/` for `<slug>.rately.com` when `tenants/<slug>/` exists, `dist/_template/` for every other shop

`deploy/nginx.conf.example` does exactly that on nginx, with one wildcard certificate (`*.rately.com`), long caching
for `assets/` and the security headers. Each site also has a `_headers` file for hosts that read it (Netlify,
Cloudflare Pages). A shop made in super admin works at once with the template; it needs a new build only when it gets
its own folder.

## Moving BLEND into Rately
1. On the test project, run the set-up with a copy of BLEND's data and check BLEND at its new address.
2. On the production server: copy BLEND's live database to it (Supabase's guide to moving a project: roles, schema
   and data, the accounts included, so passwords keep working), then run `001` to `004`. 001 makes the existing data
   shop #1, `blend`; its admin accounts become its owners. Then make yourself super admin (set-up step 3) and finish
   steps 4 to 10 there.
3. Telegram: the bot and group BLEND already used carry over; deploy `telegram-webhook` on the new server and open its
   address once. AI reports: press **MAKE REPORTS** once.
4. Point `blend.rately.com` at the server, then redirect BLEND's old address to it, keeping everything after the
   domain (`return 301 https://blend.rately.com$request_uri;` in `deploy/nginx.conf.example`), so every printed QR
   code, with its `?branch=` and `?type=`, keeps working.

## Keeping a free Supabase project awake
Supabase pauses a free project after about a week without requests. `.github/workflows/keep-awake.yml` asks it one
harmless question every 3 days. It needs two repository secrets on GitHub, `SUPABASE_URL` and `SUPABASE_ANON_KEY`
(**Settings → Secrets and variables → Actions**), and runs only from the repository's default branch. Not needed on a
paid plan or your own server.

## Trying it with test data
On the test project: `supabase/test-data.sql` adds 10,000 made-up reviews over 90 days to every open branch, and
`supabase/remove-test-data.sql` deletes exactly those (they carry a hidden test device id). Don't use Settings → Clear
Data for that: it deletes by date, real reviews included.

## Folder map
```
index.html                     page shell of a shop site (title, favicon and fonts from the shop's brand.js)
vite.config.js                 picks the shop folder (VITE_SHOP), checks it, writes the security policy
scripts/build.mjs              npm run build: every shop folder + the super admin into dist/
scripts/new-shop.mjs           npm run new-shop <slug>
tenants/                       each shop's look and words (tenants/README.md)
  blend/                       BLEND: brand.js, palette.css, questions.js, fields.js, language.js, orderTypes.js,
                               reviewsPage.js, effect.js + icons/, public/ (favicon)
  _template/                   the neutral Rately look, for every shop without a folder
superadmin/                    admin.rately.com (npm run dev:admin)
  App.jsx, Shell.jsx           sign-in gate, addresses (#/, #/shop/<slug>, #/new), the dark menu
  SignIn.jsx                   password, then the 6-digit code (first time: the QR code to scan)
  Overview.jsx                 every shop, totals, filters, "Needs you"
  ShopPage.jsx, NewShop.jsx    one shop; the five steps of a new one
  parts/                       Branches, Logins, Features (AI reports, Telegram), Billing, Look, Details
  lib/shops.js, lib/types.js   the shops' database calls and dates; business types and their questions
supabase/
  schema.sql, roles.sql, dashboard.sql   the rating site's tables, rules and dashboard numbers (run first)
  migrations/001_shops.sql     shops: every row belongs to one; roles superadmin / owner / branch; the sign-in hook
  migrations/002_ai_reports_shops.sql   AI reports for every shop (numbers, saved reports, hourly schedule)
  migrations/003_telegram_shops.sql     Telegram alerts from one Rately bot
  migrations/004_superadmin.sql         new shops' main branch, payments, the list of shops
  functions/admin-accounts/    server function: logins, new passwords, removing accounts (super admin)
  functions/ai-report/         server function: writes the AI reports with OpenAI
  telegram-webhook/            server function: /link codes and the alert buttons
  test-data.sql, remove-test-data.sql   made-up reviews for a test project
deploy/nginx.conf.example      the web server: which address serves which dist/ folder
.env.example                   Supabase URL + key, main address, the shop to show locally (copy to .env)
.github/workflows/keep-awake.yml   every 3 days: one request, so a free Supabase project isn't paused
src/
  main.jsx, App.jsx            start-up: finds the shop by its address, then the rating page or the owner area
  config/                      app-wide settings: settings.js (low-rating limit, ratings per hour, effect themes),
                               pages/limits.js (text limits); README.md
  errors/                      every error message (messages.js) and the checks that tell which error it was
  core/                        no screens: talks to Supabase and formats data
    shop.js                    the shop this address opens (its id goes with every request)
    brand.js                   the shop's brand.js, with its name from the database when left empty
    supabase.js, env.js, rest.js   the connection (from .env)
    auth.js                    sign in / out, the 6-digit code, the account's role
    routes.js                  the page addresses and old-link forwarding
    reviews.js, aiReports.js, branches.js, accounts.js, siteSettings.js, pages.js, questions.js, effect.js,
    format.js, publicUrl.js, useHashRoute.js
  ui/                          building blocks: AppBar, Card, Divider, Icon, StarRow, Splash, ErrorBoundary, styles/
  customer/                    the rating page "/" and reviews page "/#/reviews" (components/, lib/)
  effects/                     the falling pictures (FallingLayer, themes.js, icons/) and background lines (LineArt, lines.js)
  admin/                       the owner area: login/, shell/ (menu, theme, popup), settings/ (one section per
                               address), dashboard/ (tabs/: overview, reviews, followup, calendar, customers,
                               branches, ai), exports/ (CSV, PDF)
```

Import rules: `customer/` and `admin/` never import from each other, and inside `admin/` the `dashboard/` and
`settings/` folders don't either; what both need lives in `shell/`, `exports/`, `core/`, `ui/` or `effects/`. The
super admin reuses `src/core/` and nothing else.

## Where to change things
- A shop's look and words: its folder in `tenants/` (then build and upload it).
- A new shop, its branches, logins, payments, AI reports and Telegram: super admin (no code changes).
- Questions, effects, reviews page: the shop's Settings (no code changes).
- The business types new shops start from: `superadmin/lib/types.js`.
- When a rating counts as low (Follow-up, "What was wrong?", the line under name and phone): `LOW_RATING_MAX` in
  `src/config/settings.js`.
- What the AI reports say and how: the top of `supabase/functions/ai-report/index.ts`.
- A page's layout: the `.css` file next to it (colours stay in the shop's `palette.css`).
