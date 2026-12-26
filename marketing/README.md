# Rately's website (rately.com)

One page, built from the approved Design 10: big promises as titles, and under each one a picture to try out. It is separate
from the rating site: nothing here touches the rating pages, the dashboard or Supabase.

```
npm run dev:marketing     # work on it
npm run build:marketing   # the finished site, in marketing/dist/ (upload that folder)
```

**Before going live** (the build reminds you):
1. `src/config/site.js`: the WhatsApp number for "Contact us", "Choose Standard" and "Choose Pro", and the address for "Sign in".
2. `src/config/prices.js`: the real prices. The ones in there are samples; set `ARE_SAMPLES` to `false` once they are real.

| To change | Open |
|---|---|
| Colours | `src/styles/palette.css` |
| The order of the parts | `src/App.jsx` |
| The menu | `src/sections/header/Header.jsx` |
| The headline and the words under it | `src/sections/hero/Hero.jsx` |
| The café evening beside it ("Watch demo") | `src/sections/hero/Evening.jsx`; what happens when: `useEvening.js` |
| The moving logos (made-up shops) | `src/sections/logos/logos.js` |
| The result numbers and their sources | `src/sections/results/Results.jsx` |
| The four steps | `src/sections/steps/Steps.jsx`; the three rating pages: `RatingPages.jsx` |
| The coffee machine and its numbers | `src/sections/measure/Measure.jsx` |
| The laptop with every branch | `src/sections/branches/`; its numbers: `numbers.js` |
| The report on the beach | `src/sections/report/Report.jsx` |
| The six specialties | `src/sections/features/Features.jsx` (the words) and `scenes/` next to it (one file per café scene) |
| The two packages, extra branches, paying by year | `src/sections/pricing/Pricing.jsx` |
| Questions and answers | `src/sections/questions/Questions.jsx` |
| The last screen and its street | `src/sections/closing/` |
| Page title and description | `index.html` |
