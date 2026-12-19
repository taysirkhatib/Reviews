# config: what changes from one company to the next

Plain settings only, no screens. A new company copy usually edits the first three files and leaves the rest.

| File | What it holds |
|---|---|
| `brand.js` | Name, ® mark, subtitle, tab title, logo, favicon, web fonts, divider mark, thank-you badge. Also read by `vite.config.js` (keep the path). |
| `questions.js` | The rating questions: wording (English and Arabic), short names, icons, order, database keys. |
| `fields.js` | The boxes under the questions (order, “Tell us more”, name, phone): wording in English and Arabic, icon, required, shown. |
| `language.js` | The EN / AR switch on the rating page: the form's words in English and Arabic. |
| `palette.css` | Every colour and the font families, Cairo for Arabic included (rating page, dashboard dark / light, PDF). |
| `settings.js` | App-wide numbers: the low-rating limit, the phone country code, ratings per hour, the falling-effect themes. |
| `pages/reviewsPage.js` | The reviews page (`/#/reviews`): its starting words, the badges switch and the words highlighted in the top comments. |
| `pages/limits.js` | How long the words on the reviews page may be. |

The questions, the boxes and the two pages' words are only starting points: admins change them in Settings, and what they save is kept in
the database. Error messages are not here: they are all in `src/errors/messages.js`.
