# tenants: each shop's own design and starting words

Every shop on Rately runs the same site; this folder holds what differs: one folder per shop that has a design of its
own, named like its address (`tenants/blend/` is `blend.rately.com`). `_template/` serves every shop without a folder:
neutral, and coloured in super admin (**Rating page → Look**), so a shop made there works at once.

| File | What it holds |
|---|---|
| `look.js` | The design in short: its six colours, lettering, name, small line and logo, and the colours of its other side for the Dark / Light switch. Super admin shows these. |
| `palette.css` | Every colour and the font families (rating page, dashboard dark / light, printed reports). |
| `brand.js` | Name, ® mark, small line, logo, favicon, tab title, web fonts, divider mark, thank-you badge. `id` / `name` left `""` use the shop's address name and its name from super admin. |
| `questions.js` | The questions the shop starts with: wording (English and Arabic), short names, icons, order. |
| `fields.js` | The boxes under the questions (order, "Tell us more", name, phone): wording, icon, required, shown. |
| `figures.js` | A small figure standing on each question's box on the rating page (pictures in `icons/`), or `null`. `SCENE`: the shop's own wall behind the card, a card of its own with pictures around it, thank-you picture and divider drawing, or `null`. Every part: `_template/figures.js`. |
| `language.js` | The EN / AR switch on the rating page: the form's words in English and Arabic. |
| `orderTypes.js` | The order types, one rating QR code each per branch (in-house, takeaway / delivery). |
| `reviewsPage.js` | The reviews page (`/#/reviews`): its starting words and the names on top comments. |
| `effect.js` | The shop's own falling themes in Effects, one or two (pictures in `icons/`), or `null`. |
| `public/` | Files served as they are: the favicon, a logo. Write them in `brand.js` without `public/`. |

These are only where a shop starts: what the super admin and the owner save (name, words, questions, boxes, order types,
effects, reviews page) is in the database and wins. The one exception is **the colours of a shop with its own folder**:
guests always see the folder's, and the ones picked in super admin change its dashboard.

## A shop's own design
1. Create the shop in super admin (its address name, e.g. `olive`).
2. `npm run new-shop olive` copies `_template/` to `tenants/olive/`.
3. Code the design, dark or light:
   - `palette.css`: the first blocks are the design as guests see it. The `--light-…` block is the dashboard's light theme
     (its night theme uses the first blocks, or `other` below when the design is light). The `--print-…` block is for paper.
   - `brand.js`: the name, fonts, favicon and tab.
   - `look.js`: the same colours, lettering and name in short. Keep it in step with the two files above. A drawn logo goes
     in `icons/` and is imported here (`logo`): super admin shows it too, until another one is uploaded.
4. Its **other side**, for the Dark / Light switch in super admin: `other` in `look.js`, six colours (`null` = made from the
   design's own). To fine-tune it, end `palette.css` with a `:root[data-side="light"] { … }` block (`"dark"` for a light
   design) that holds only what should differ. Write plain colours there, never `var(--light-…)`: those follow the
   dashboard's colours picked in super admin. BLEND's folder is an example of both.
5. Look at it: `VITE_SHOP=olive` in `.env`, then `npm run dev`.
6. `npm run build olive` and `npm run build admin` (super admin shows the shop's design too), then upload both folders.

The layout of the pages is the same for every shop (`src/customer/`): a folder changes colours, letters, pictures and words.

## Building and hosting
`npm run build` builds every folder here into `dist/<folder>/`, `dist/_template/` included, and the super admin
site (`superadmin/`) into `dist/admin/`. `npm run build blend` builds only that one, `npm run build admin` only the
super admin. A build stops if a shop's files hold what the shared database can't take: question keys
other than `speed`, `staff` and `coffee` (its question columns), order types other than `inhouse` and `takeaway`,
or a missing favicon.

The web server sends `admin.rately.com` to `dist/admin/`, and `<slug>.rately.com` to `dist/<slug>/` when that
folder exists, or to `dist/_template/` otherwise. Each folder is a complete site holding only its own files.
