# config: app-wide settings

Plain settings only, no screens, the same for every shop. Each shop's own look and words (brand, colours,
questions, boxes, form words, order types, reviews page, falling theme) are in its folder: see `tenants/README.md`.

| File | What it holds |
|---|---|
| `settings.js` | App-wide numbers: the low-rating limit, ratings per hour, the falling-effect themes (the phone country code is the shop's, set in super admin). |
| `pages/limits.js` | How long the words on the reviews page may be. |

Error messages are not here: they are all in `src/errors/messages.js`.
