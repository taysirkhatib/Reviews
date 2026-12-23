# tenants: each shop's own look and words

Every shop on Rately runs the same site; this folder holds what differs: one folder per shop, named like its
address (`tenants/blend/` is `blend.rately.com`). `_template/` is the neutral Rately look. It serves every shop
that has no folder yet, so a shop made in super admin works at once and gets its own look later.

| File | What it holds |
|---|---|
| `brand.js` | Name, ® mark, subtitle, tab title, logo, favicon, web fonts, divider mark, thank-you badge. `id` / `name` left `""` use the shop's address name and its name from super admin. |
| `palette.css` | Every colour and the font families (rating page, dashboard dark / light, PDF report). |
| `questions.js` | The questions the shop starts with: wording (English and Arabic), short names, icons, order. |
| `fields.js` | The boxes under the questions (order, "Tell us more", name, phone): wording, icon, required, shown. |
| `language.js` | The EN / AR switch on the rating page: the form's words in English and Arabic. |
| `orderTypes.js` | The order types, one rating QR code each per branch (in-house, takeaway / delivery). |
| `reviewsPage.js` | The reviews page (`/#/reviews`): its starting words and the names on top comments. |
| `effect.js` | The shop's own falling theme in Settings > Effects (pictures in `icons/`), or `null`. |
| `public/` | Files served as they are: the favicon, a logo. Write them in `brand.js` without `public/`. |

Questions, boxes and the reviews page are only where a shop starts: owners and the super admin change them in
Settings, and what they save in the database wins. New shops get the questions of their business type there.

## A new shop
1. Create the shop in super admin (its address name, e.g. `olive`). It opens with the `_template` look.
2. `npm run new-shop olive` copies `_template/` to `tenants/olive/`.
3. Give it the shop's look: colours and fonts in `palette.css`, name and logo in `brand.js`, its own words.
   To see it, put `VITE_SHOP=olive` in `.env` and run `npm run dev`.
4. `npm run build olive`, then upload `dist/olive/`.

## Building and hosting
`npm run build` builds every folder here into `dist/<folder>/`, `dist/_template/` included, and the super admin
site (`superadmin/`) into `dist/admin/`. `npm run build blend` builds only that one, `npm run build admin` only the
super admin. A build stops if a shop's files hold what the shared database can't take: question keys
other than `speed`, `staff` and `coffee` (its question columns), order types other than `inhouse` and `takeaway`,
or a missing favicon.

The web server sends `admin.rately.com` to `dist/admin/`, and `<slug>.rately.com` to `dist/<slug>/` when that
folder exists, or to `dist/_template/` otherwise. Each folder is a complete site holding only its own files.
