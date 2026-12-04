# Customer rating site (React + Vite + Supabase)

A rating page for customers (`/`) and an owner dashboard (`/#/admin`) for one company per deployment.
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
3. **Authentication → Users → Add user → Create new user**: the owner's email and password, with **Auto Confirm User** ticked.
4. **Authentication → Sign In / Providers**: turn **Allow new users to sign up** off. Any signed-in user can read the reviews.
5. **Project Settings → API Keys**: copy the Project URL and the anon / publishable key into `.env`
   (copy `.env.example`), or into the hosting service's environment variables:
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. They are built into the site, so rebuild after changing them.
6. Run `npm install` and `npm run build`, then upload `dist/`. The site works from any folder on any static host.

Optional, in `src/config/settings.js`: `COUNTRY_CODE` (added to phone numbers for call / WhatsApp links),
`LOW_RATING_MAX` and `RATINGS_PER_HOUR` (keep the last one in step with the `3` in `schema.sql`).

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
.env.example                   Supabase URL + key template (copy to .env)
src/
  main.jsx, App.jsx            start-up and the "/" vs "/#/admin" switch
  config/
    brand.js                   company name, subtitle, title, logo, favicon, fonts   <- per company
    questions.js               the rating questions                                  <- per company
    palette.css                colours and fonts                                     <- per company
    settings.js                low-rating limit (3 stars), country code (961), ratings per hour
  shared/                      used by more than one page
    components/                AppBar (company header), Card, Divider, Icon, StarRow, Splash
    hooks/useHashRoute.js
    lib/                       supabase.js, api.js (all database calls), format.js, env.js, publicUrl.js
    styles/                    base.css (background, buttons, inputs, header), animations.css, card.css (rate + login look)
  pages/
    rate/                      customer screen: RatePage + RatePage.css
      components/              Questions, CommentBox, ContactBox, ThankYou, RateLimited
      lib/                     submitReview.js, device.js (spam protection)
    login/                     owner login: LoginPage + LoginPage.css
    dashboard/                 DashboardPage (login check), Dashboard + Dashboard.css
      components/              Toolbar, TimeFilter, Tabs, KpiCards, CountSelect, ReviewsTable, CommentsTable,
                               ClearDataPanel, Modal (+ Modal.css), StickyBar, BackToTop, Skeleton
        charts/                TrendChart, QuestionTrends, SpreadBars
      hooks/                   useReviews, useDashboardTheme, useDelayed, useScrollState
      lib/                     timeFilter.js, csv.js, pdf.js
      tabs/                    one folder per tab:
        overview/              KPIs, rating trend (overall / by service), spread, by category, latest comments
        reviews/               filters (question, stars, comment) + EXPORT CSV / EXPORT PDF
        followup/              FollowUpTab, FollowUpDetails (popup), FollowUp.css
        calendar/              CalendarTab, DayDetails (popup), Calendar.css
```

## Where to change things
- Branding, questions, colours: the three files in "Set up a new company".
- When to ask for name/phone and add to Follow-up: `LOW_RATING_MAX` in `src/config/settings.js`.
- A page's layout: the `.css` file next to that page (colours stay in `palette.css`).
