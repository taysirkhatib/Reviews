# Blend rating site (React + Vite + Supabase)

Customers use `/`. The owner uses `/#/admin` (or taps the small coffee bean 2 times).

## Getting started
1. Copy `.env.example` to `.env` and fill in your Supabase URL and anon key.
2. Run `supabase/schema.sql` in the Supabase SQL Editor (fresh install).
3. `npm install`, then `npm run dev` (local) or `npm run build` (files for hosting go to `dist/`).

## Folder map
```
index.html                     page shell
public/blend.png               favicon
supabase/schema.sql            database table, security rules, live-calendar switch
.env.example                   Supabase URL + key template (copy to .env)
src/
  main.jsx, App.jsx            start-up and the "/" vs "/#/admin" switch
  config/
    settings.js                low-rating limit (3 stars), default country code (961)
    questions.js               the rating questions  <- edit questions here
  shared/                      used by more than one page
    components/                AppBar (BLEND header), Card, Divider (coffee bean), Icon, StarRow
    hooks/useHashRoute.js
    lib/                       supabase.js, api.js (all database calls), format.js
    styles/                    base.css (colours, fonts, background), animations.css, card.css (rate + login look)
  pages/
    rate/                      customer screen: RatePage + RatePage.css
      components/              Questions, CommentBox, ContactBox, ThankYou
    login/                     owner login: LoginPage + LoginPage.css
    dashboard/                 DashboardPage (login check), Dashboard + Dashboard.css
      components/              Toolbar, TimeFilter, Tabs, KpiCards, CountSelect, ReviewsTable,
                               CommentsTable, ClearDataPanel, Modal (+ Modal.css)
        charts/                TrendChart, QuestionTrends, SpreadBars
      hooks/useDashboardTheme.js
      lib/                     timeFilter.js, csv.js, pdf.js
      tabs/                    one folder per tab:
        overview/              KPIs, rating trend (overall / by service), spread, by category, latest comments
        reviews/               filters (question, stars, comment) + EXPORT CSV / EXPORT PDF
        followup/              FollowUpTab, FollowUpDetails (popup), FollowUp.css
        calendar/              CalendarTab, DayDetails (popup), Calendar.css
```

## Where to change things
- Questions customers rate: `src/config/questions.js` (a new question also needs a column in `supabase/schema.sql`).
- When to ask for name/phone and add to Follow-up: `LOW_RATING_MAX` in `src/config/settings.js`.
- Colours and fonts: the `:root` block in `src/shared/styles/base.css`.
- A page's look: the `.css` file next to that page.
