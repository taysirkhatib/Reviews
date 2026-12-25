# Rately's website (rately.com)

One page, built from the approved Design 9, version 1, with the "Why Rately" part from Features V6h. It is separate from
the rating site: nothing here touches the rating pages, the dashboard or Supabase.

```
npm run dev:marketing     # work on it
npm run build:marketing   # the finished site, in marketing/dist/ (upload that folder)
```

**Before going live:** fill in `src/config/site.js` (the WhatsApp number for "Contact us", the address for "Sign in").

| To change | Open |
|---|---|
| Colours | `src/styles/palette.css` |
| The menu | `src/sections/header/Header.jsx` |
| Headline and cards | `src/sections/hero/` (the short demo: `useGuestDemo.js`) |
| The moving logos (made-up shops) | `src/sections/logos/logos.js` |
| The result numbers and their sources | `src/sections/results/Results.jsx` |
| The six specialties | `src/sections/features/Features.jsx` (the words) and `scenes/` next to it (one file per café scene) |
| Page title and description | `index.html` |
