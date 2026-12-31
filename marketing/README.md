# Rately's website (rately.com)

One page, built from the approved light design (look D): big promises as titles, and a picture with each one. It is separate
from the rating site: nothing here touches the rating pages or the dashboard. Only "Book a demo" sends something: to the
function `supabase/functions/demo-request`, which writes it to your Telegram.

```
npm run dev:marketing     # work on it
npm run build:marketing   # the finished site, in marketing/dist/ (upload that folder)
```

**Before going live** (the build reminds you):
1. `src/config/site.js`: the address "Book a demo" sends to (set the function up first: the main `README.md`, "Server
   functions"), and the WhatsApp number for "Ask us". Until then the form says it didn't go through.
2. `src/sections/logos/logos.js`: the moving logos are made-up shops. Put in real customers, with their permission.
3. `src/config/results.js`: **the four percentages are made up.** Put in your real ones, then set `ARE_MADE_UP` to `false`.
4. `src/config/prices.js`: check that the prices are the ones you stand behind.

| To change | Open |
|---|---|
| Colours | `src/styles/palette.css` |
| The order of the parts | `src/App.jsx` |
| The page's size | `src/styles/base.css`, at the top: computers see it 1596 wide (a higher number makes everything smaller) and zoomed to the window |
| The menu | `src/sections/header/Header.jsx` |
| The headline and the words under it | `src/sections/hero/Hero.jsx` |
| The picture beside it | `src/sections/hero/Stage.jsx`; what happens when: `Stage.css`; the laptop's numbers: `Dashboard.jsx` |
| The moving logos (made-up shops) | `src/sections/logos/logos.js` |
| **The four percentages** and the line under each | `src/config/results.js` |
| The five steps on the table | `src/sections/steps/Steps.jsx` (the words) and one file per picture next to it |
| The laptop with every branch | `src/sections/branches/`; its words and numbers: `numbers.js` |
| The report on the beach | `src/sections/report/Report.jsx` |
| The six specialties | `src/sections/features/Features.jsx` (the words) and `scenes/` next to it (one file per picture) |
| **The prices** | `src/config/prices.js` |
| What is in each package, extra branches, the free month | `src/sections/pricing/Pricing.jsx` |
| Questions and answers | `src/sections/questions/Questions.jsx` |
| The "Book a demo" pop-up | `src/sections/demo/Demo.jsx`; the Telegram message: `supabase/functions/demo-request/index.ts` |
| The last screen and its street | `src/sections/closing/` |
| The links at the bottom of the page | `src/sections/footer/Footer.jsx` |
| Page title and description | `index.html` |
