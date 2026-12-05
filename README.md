# Customer rating site (React + Vite + Supabase)

A rating page for customers (`/`), an owner dashboard and an admin Settings page (both behind the login at
`/#/admin`), for one company per deployment.
It is set up for **Blend Drive-Thru Coffee**; see "Set up a new company" below to reuse it.

## Set up a new company
Each company gets its own copy of this site (its own branch, fork or folder), its own deployment and its own
Supabase project. Only these three files change:

| File | What goes in it |
|---|---|
| `src/config/brand.js` | Name, ® mark, subtitle, browser tab title, logo, favicon, web fonts, the divider mark and thank-you badge, a short `id` (used in export file names) |
| `src/config/questions.js` | The questions: wording, short dashboard names, icons, order, and their database keys |
| `src/config/palette.css` | Every colour (accent, background, text, buttons, borders, the dashboard's dark and light themes, the PDF report) and the three font families |

**Brand assets** (logo, favicon) go in `public/brands/<id>/`, e.g. `public/brands/acme/logo.svg`, and are
written in `brand.js` without `public/`: `logo: "brands/acme/logo.svg"`. Leave `logo: null` to show the
name as text instead.

**Supabase (one project per company):**
1. Create a new project at supabase.com.
2. In `supabase/schema.sql`, replace the three question columns (`coffee`, `speed`, `staff`) with one column per key in
   `questions.js`. Then paste the whole file into **SQL Editor** and run it.
3. Run `supabase/roles.sql` in the SQL Editor too (admin / owner roles).
4. **Authentication → Users → Add user → Create new user** for you and for the shop owner, with **Auto Confirm User**
   ticked. Then give each a role in the SQL Editor (see "Accounts and roles" below).
5. **Authentication → Hooks → Add hook → Customize Access Token (JWT) Claims** → Postgres → `public` →
   `custom_access_token_hook`, and enable it. Accounts without a role can then no longer sign in.
   Do this only after step 4, or it locks you out too.
6. **Authentication → Sign In / Providers**: turn **Allow new users to sign up** off.
7. **Project Settings → API Keys**: copy the Project URL and the anon / publishable key into `.env`
   (copy `.env.example`), or into the hosting service's environment variables:
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. They are built into the site, so rebuild after changing them.
8. Run `npm install` and `npm run build`, then upload `dist/`. The site works from any folder on any static host.

Optional, in `src/config/settings.js`: `COUNTRY_CODE` (added to phone numbers for call / WhatsApp links),
`LOW_RATING_MAX` and `RATINGS_PER_HOUR` (keep the last one in step with the `3` in `schema.sql`).

## Accounts and roles
Everyone signs in at `/#/admin` (or by tapping the mark under the rating form twice). What they see depends
on the role you give their account in Supabase's SQL Editor:

```sql
select public.set_user_role('you@example.com',   'admin');  -- Settings page + dashboard
select public.set_user_role('owner@example.com', 'owner');  -- dashboard only
select public.set_user_role('old@example.com',   null);     -- no access
```

Accounts without a role **can't sign in** (the sign-in hook from step 5 refuses them with "This account has
no access"), and the database won't show them any reviews either. Only admins can delete reviews. A role
change applies at that person's next sign-in, or within about an hour if they're signed in; removing a role
signs them out at that point. All of this is explained at the top of `supabase/roles.sql`, with a query that
lists every account and its role.

## Changing questions later
Rewording, reordering, changing icons or removing a question needs no database change: answers are stored
under the question's `key`, so old reviews stay with their question. Adding a question needs a new column
first. A question that now measures something else needs a **new** key and column, so that old answers aren't
mixed in. The SQL for both is at the top of `questions.js`.

## Folder map
```
index.html                     page shell (title, favicon and fonts filled in from brand.js by vite.config.js)
public/brands/<id>/            each company's favicon / logo
supabase/schema.sql            database table, security rules, live-calendar switch, spam limits
supabase/roles.sql             admin / owner roles: set_user_role(), and who may read / update / delete
.env.example                   Supabase URL + key template (copy to .env)
src/
  main.jsx, App.jsx            start-up and the "/" vs "/#/admin" switch
  config/
    brand.js                   company name, subtitle, title, logo, favicon, fonts   <- per company
    questions.js               the rating questions                                  <- per company
    palette.css                colours and fonts                                     <- per company
    settings.js                low-rating limit (3 stars), country code (961), ratings per hour
  core/                        no screens: talks to Supabase and formats data
    supabase.js, env.js        the connection (from .env)
    auth.js                    sign in / out and the account's role (the only file using Supabase Auth)
    reviews.js                 every read / change of the reviews table
    format.js, publicUrl.js, useHashRoute.js
  ui/                          building blocks used by every screen
    AppBar (company header), Card, Divider, Icon, StarRow, Splash (+ Splash.css)
    styles/                    base.css (background, buttons, inputs, header), animations.css, card.css (rate + login look)
  customer/                    what customers see at "/"
    RatePage + RatePage.css
    components/                Questions, CommentBox, ContactBox, ThankYou, RateLimited
    lib/                       submitReview.js, device.js (spam protection)
  admin/                       the owner area at "/#/admin" (downloaded only when opened)
    AdminArea.jsx              sign-in + role check, then picks the page
    shell/                     shared by dashboard and settings: admin.css (card, header, buttons, panels,
                               light theme), useAdminTheme.js (sun / moon switch)
    exports/                   csv.js, pdf.js
    login/                     LoginPage (+ LoginPage.css), NoAccess (signed in without a role)
    settings/                  admin-only SettingsPage + Settings.css
      sections/                one file per settings section: ClearDataSection
    dashboard/                 Dashboard + Dashboard.css
      components/              Toolbar, TimeFilter, Tabs, KpiCards, CountSelect, ReviewsTable, CommentsTable,
                               Modal (+ Modal.css), StickyBar, BackToTop, Skeleton
        charts/                TrendChart, QuestionTrends, SpreadBars
      hooks/                   useReviews, useDelayed, useScrollState
      lib/                     timeFilter.js
      tabs/                    one folder per tab:
        overview/              KPIs, rating trend (overall / by service), spread, by category, latest comments
        reviews/               filters (question, stars, comment) + EXPORT CSV / EXPORT PDF
        followup/              FollowUpTab, FollowUpDetails (popup), FollowUp.css
        calendar/              CalendarTab, DayDetails (popup), Calendar.css
```

Import rules: `customer/` and `admin/` never import from each other, and inside `admin/` the `dashboard/` and
`settings/` folders don't either; whatever both need lives in `shell/`, `exports/`, `core/` or `ui/`. When
Settings deletes reviews, `core/reviews.js` tells anyone listening (the calendar empties its cache).

## Where to change things
- Branding, questions, colours: the three files in "Set up a new company".
- When to ask for name/phone and add to Follow-up: `LOW_RATING_MAX` in `src/config/settings.js`.
- A page's layout: the `.css` file next to that page (colours stay in `palette.css`).
