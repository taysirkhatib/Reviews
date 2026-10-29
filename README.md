# Blend rating site (React + Vite + Supabase)

Customers use `/`. The owner uses `/#/admin` (or taps the small coffee bean 3 times).

## Folder map
```
index.html                  page shell
package.json, vite.config.js
.env.example                Supabase URL + key template (copy to .env)
supabase/schema.sql         database table + security rules (fresh install)
src/
  main.jsx, App.jsx         start-up and the "/" vs "/#/admin" switch
  config.js                 low-rating limit (3 stars), default country code (961)
  data/questions.js         the rating questions  <- edit questions here
  styles/                   theme.css (colors, fonts) + one css file per feature
  lib/                      supabase.js, api.js (all database calls), format.js, csv.js
  hooks/useHashRoute.js
  components/               AppBar, Questions, CommentBox, ContactBox, StarRow, Divider, Card, ThankYou
  components/dashboard/     Dashboard, Toolbar, Tabs, OverviewTab, QuestionsTab,
                            FollowUpTab, CommentsTab, ClearDataPanel, KpiCards, TrendChart, SpreadBars
  pages/                    RatePage, LoginPage, DashboardPage
```
