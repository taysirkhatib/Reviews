# Rately: customer ratings for many shops (React + Vite + Supabase)

## Run it on your computer
Open a terminal in this folder (VS Code: **Terminal → New Terminal**). The first time only, type `npm install`. Then type
the line of the site you want and open the address it shows (http://localhost:5173/). **Ctrl + C** stops it.

| Site | Type | What you see |
|---|---|---|
| **BLEND**, or another shop | `npm run dev` | its rating page. Add `#/login` to the address for the dashboard and Settings, `reviews/` for the reviews page |
| **Super admin** | `npm run dev:admin` | its sign-in page, then every shop |
| **Rately's website** (marketing) | `npm run dev:marketing` | the page that sells Rately |
| **Atera Dev's website** | `npm run dev:ateradev` | your team's own page |

- **All of them together:** a new terminal for each. The second site opens at http://localhost:5174/, the third at
  http://localhost:5175/. What you change in the code shows at once.
- **Which shop:** the line `VITE_SHOP=blend` in the file `.env`. Without it the page says "There's no page at this
  address". For another shop write its address name (`VITE_SHOP=olive`): the running site changes by itself.
- **What works before Rately has its own database** ("Setting up Rately" below): the whole website, and a look at BLEND's
  rating page and the sign-in pages. Signing in, sending a rating and everything in the super admin need that database.

**The files to upload:** `npm run build` makes every shop folder, the template and the super admin in `dist/`
(`npm run build blend`, `npm run build admin`: only that one), `npm run build:marketing` the website in `marketing/dist/`, `npm run build:ateradev` Atera Dev's in `ateradev/dist/`.
**A design folder for a shop:** `npm run new-shop olive` copies `tenants/_template/` to `tenants/olive/`.

## What it is
Rately gives every shop a rating page, a reviews page, a dashboard and Settings, all from one database and one
code base. Each shop has its own address, its own branches (each with its own QR codes and logins) and sees only its
own data. Only Rately (you, the super admin) creates shops and their logins.

| Address | What it is |
|---|---|
| `<slug>.rately.com` | a shop: the rating page (`?branch=<code>`, `?type=inhouse` / `takeaway`), `/reviews/`, and behind the login `/#/dashboard`, `/#/settings` |
| `admin.rately.com` | the super admin: every shop and everything about it (you and the admins you add, with a 6-digit code) |
| `rately.com` | the website that sells Rately: `marketing/`, with its own `marketing/README.md` |

**BLEND Drive-Thru Coffee** is shop #1 (`blend.rately.com`). The one-shop version it ran before stays on the git
branch `main` (tag `v1-single-shop`); Rately is on the branch `saas`.

## Setting up Rately (once)
Try everything on a **separate test project** first, never on BLEND's live project.

1. Create a Supabase project.
2. In the **SQL Editor**, run these files in this order, each as a whole:
   1. `supabase/schema.sql`, `supabase/roles.sql`, `supabase/dashboard.sql` (the rating site's tables and rules)
   2. in `supabase/migrations/`, from `001` to `009`: many shops (it makes shop #1, `blend`), AI reports, Telegram,
      the four parts of the super admin (`004` to `007`), live tables (`008`) and live ratings (`009`)

   Each one ends with "Success". If one stops with an error, nothing of that file was changed: fix what it says and run it
   again. If it says pg_cron or pg_net is missing, switch it on in **Database → Extensions** first.

   `001` to `009` can be run again at any time, but in order: after running one of them again, run the ones after it too.
   A database that had all of them before 29 December runs `dashboard.sql` again, then `001` to `009` (custom logins, takeaway
   or delivery), and gets the changed `admin-accounts` function (step 8). One that had them before 31 December: `001` to `009`
   (passwords shown in Logins, a removed login or a suspended shop is shut out at once, 30 ratings an hour to a branch from one internet address, the
   reviews page starts closed) and the changed `admin-accounts` and `demo-request` functions.
   One that had them before 1 January 2027: `002` to `009`, and the changed `ai-report` function (the new AI report).
   `dashboard.sql` can be run again at any time, by itself. The other files of the one-shop days (`schema.sql`,
   `roles.sql`, `upgrade-fast-dashboard.sql`, `ai-reports.sql`, `telegram.sql`) refuse to run once the database has many
   shops: their rules would let one shop's owner read every shop.
3. **Authentication → Users → Add user → Create new user** for yourself, with **Auto Confirm User** ticked. Then, in
   the SQL Editor: `select public.set_user_role('you@example.com', 'superadmin');`
4. **Authentication → Hooks → Add hook → Customize Access Token (JWT) Claims** → Postgres → `public` →
   `custom_access_token_hook`, and enable it. Accounts without a role, and the logins of a suspended shop, can then no
   longer sign in, and the Activity log shows who signed in. Do this only after step 3, or it locks you out too.
5. **Authentication → Sign In / Providers**: turn **Allow new users to sign up** off. Under **Email**, set **Minimum
   password length** to 12 and turn on **Prevent use of leaked passwords** if the plan has it.
6. **Authentication → Sessions**: set the access token (JWT) expiry to **900** seconds. A removed role or login then
   loses access within 15 minutes; signed-in staff notice nothing.
7. **Authentication → Multi-Factor**: keep **TOTP (app authenticator)** on: the super admin needs it.
8. Put the server functions on Supabase (see "Server functions").
9. Copy `.env.example` to `.env`: the Project URL and anon / publishable key (**Project Settings → API Keys**), the
   main address (`VITE_ROOT_DOMAIN=rately.com`) and the shop to show on your computer (`VITE_SHOP=blend`). They are
   built into the sites: rebuild after changing them. The secret key never goes there.
10. `npm install`, `npm run build`, upload `dist/` and set up the web server (see "Building and hosting").
11. Sign in at `admin.rately.com`. The first time it shows a QR code for your authenticator app. Make your backup codes in
    **Your account**, then open **System health**: every service should say "Working". Opening it also tells the
    AI schedule where its function is.

## Server functions
Four small programs that run on Supabase, for what needs its secret key. In **Edge Functions → Deploy a new function →
Via Editor**: give it exactly this name, paste the whole file, **Deploy**. Then switch **off** "Verify JWT" in the
function's settings: each one checks by itself who is calling. When a file here changes, paste it again.

| Name | File | Does |
|---|---|---|
| `admin-accounts` | `supabase/functions/admin-accounts/index.ts` | makes, changes and removes logins; sets and shows passwords; brings logins back when a shop is restored |
| `ai-report` | `supabase/functions/ai-report/index.ts` | writes the AI reports |
| `telegram-webhook` | `supabase/telegram-webhook/index.ts` | the bot: links a shop's group, answers "/id", and "Mark as contacted" under an alert |
| `demo-request` | `supabase/functions/demo-request/index.ts` | "Book a demo" on Rately's website: sends the request to your own Telegram |

- **For `ai-report`:** in **Edge Functions → Secrets** add `OPENAI_API_KEY` (Rately's key: it pays for every shop's
  reports). Optional: `OPENAI_MODEL` (default `gpt-6-luna`) and `OPENAI_EFFORT` (`none`, `low`, `medium`, `high`;
  default `medium`).
- **For `telegram-webhook`:** make the bot first (see "Telegram alerts"), then open super admin →
  **System health**: it connects the bot.
- **For `demo-request`:** the bot must be working first. Send `/id` to it in the chat or group that should get the requests,
  and add that number in **Edge Functions → Secrets** as `DEMO_CHAT_ID`. Then put the function's address in
  `marketing/src/config/site.js` (`demoForm`) and build the website. It takes 5 requests an hour from one visitor.

## A new shop
**admin.rately.com → New shop** has five steps:
1. **Shop:** its name, address (`olive` → `olive.rately.com`), business type (it starts with that type's questions),
   country, time zone, and the owner's name and WhatsApp number.
2. **Look:** a ready colour set or your own colours, dark or light, the lettering and the logo. A shop whose design is
   already coded in `tenants/` starts with that design.
3. **Branches:** each with its link name and, if you want, a login for its manager; one or two QR codes a branch.
4. **Logins:** the owner's username (`owner`, or another) and, if you want, the managers'. Type each
   password (12 characters or more, no spaces), or press **Suggest** for a made one. They aren't kept with a shop in setup: when you
   come back to it, type them again.
5. **Go live:** the price of a branch, monthly or yearly, and the first payment. **Put it live** opens the shop and
   gives you the message with the sign-in address, username and password to send.

What you filled in is kept when you leave: the shop waits **in setup** (it takes no ratings yet) and **Shops →
Continue** carries on. There are no emails to shops: for a forgotten password, press the eye in the shop's **Logins**.

## The super admin
`admin.rately.com` is in English only and hidden from search engines.

| Page | What it is for |
|---|---|
| Overview | totals, revenue and reviews by month, what needs attention, the busiest shops, the latest changes |
| Shops | every shop, with filters and search. **Manage** opens one |
| Customers | the customers of every shop in groups (new, returning, loyal, unhappy, lost); a CSV file for one shop at a time |
| Billing | what each shop pays and until when, recording a payment, the payments month by month |
| AI use | the reports of each shop, what they cost, and the switch |
| System health | whether each service answers, what failed, the nightly jobs |
| Database & storage | sizes, backups, **Back up now**, **Restore a shop** |
| Activity log | who changed, exported, paid or signed in, when and from where (kept 2 years) |
| Admins | the admins of this site and their roles; the devices signed in; signing out by itself when nothing is done |

**One shop** has its own panel on the left, with all its parts and how each stands; the menu beside it folds to icons. The
shop's name on top switches to another shop, at the same part. On a phone a press on the shop's name opens the list.
- **Overview:** a late payment with its buttons, the numbers, the branches and the owner.
- **Reviews** (summary, calendar, AI reports): numbers only, what guests wrote stays with the shop.
- **Rating page:** Look and words, Questions, Effects, Reviews page, each with a live preview. Saved changes show on the
  shop's site at once, without a build.
- **Branches:** add, rename, close, delete, QR codes, one or two codes a branch, who gets each branch's Telegram alerts.
- **Tables:** whether the shop has live tables and in which design; for each branch, its floor to draw or change, and the QR
  code of every table: one by one, or all in one ZIP file.
- **Logins:** the owners', managers' and custom logins, new passwords.
- **Billing:** its price, payments, a WhatsApp reminder or receipt.
- **Alerts and AI:** the Telegram alerts and who gets them, the AI reports on or off, and **Messages to
  customers**: whether the shop has **SEND MESSAGE** on its Customers page (on at first).
- **Settings:** Details (name, country, notes for you, **Suspend**, **Delete**) and Data (how long reviews are kept,
  clearing some, exporting everything, restoring).

When somebody else saved the same page after you opened it, saving asks before it overwrites theirs.

**The admins' roles** (Admins → Add an admin):

| | Full control | Billing | View only |
|---|---|---|---|
| Shops and their numbers | yes | sees | sees |
| Payments and prices | yes | yes | sees |
| Rating pages, branches, logins | yes | no | sees |
| Phone numbers, exports | yes | no | no |
| Clear, delete, restore | yes | no | no |
| Admins | yes | no | no |

**Signing in:** email and password, then the 6-digit code of an authenticator app (Google Authenticator, Microsoft
Authenticator, 1Password…). These accounts work on `admin.rately.com` only, and a shop's login is refused there.

**A lost phone:** sign in with one of the ten backup codes (**Your account → Backup codes**), then **Move to a new phone**.
Without backup codes, in the SQL Editor:
```sql
delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'you@example.com');
```
The next sign-in shows a new QR code. Change your password too if the phone may be in someone else's hands.

## Payments
Every shop pays a price per open branch, monthly or yearly. You record each payment by hand (cash, Whish, OMT, bank
transfer, card); it moves the shop's paid-until date.
- A shop is **due soon** 7 days before that date and **late** after it. Only you see that: nothing is closed by
  itself, you suspend a shop by hand.
- A late payment counts from the old due date: due 16 December and paid on the 25th = paid until 16 January.
- A branch opened in the middle of a period is charged from the next payment.
- **Send a reminder** and the receipt open WhatsApp with the message ready, in English or Arabic; you press send.

**Suspend** closes the rating page and the logins and keeps the data; recording a payment can turn the shop back on.
**Delete** closes the shop at once; for 30 days it can be restored, then everything it owns is erased for good.

## A shop's logins and roles
| Role | Sees |
|---|---|
| Owner | every branch of their shop; Settings: Questions, Effects, Reviews page, and Branches (links and QR codes to look at) |
| Manager | one branch of their shop: its dashboard, without the Branches tab and without Settings |
| Custom | only the pages you switch on for this login, of one branch or of every branch. You name the role ("Cashier") |

**A custom login** opens on the first of its pages. The others aren't in its menu, their addresses lead back, and the database
refuses their data. Guests' phone numbers reach it only with Follow-up or Customers. Whoever may open a page may also do what
is done there (mark as contacted, change the tables, save the questions). Change the pages with the pencil: they count from the
next sign-in, or within 15 minutes.

With **live tables** on, both have the Tables tab too, and draw the floor: the owner every branch's, a manager their own.

They all sign in with a **username** and password. Logins are made in super admin (**Logins → New login**): type a
password or press **Suggest**, and it opens the message to send. The pencil there changes a username (the password stays, and they sign in
again), the key sets a new password. The eye shows the username and password, ready to send again
(full control only, and each look is in the Activity log). Passwords made before this existed can't be shown: set a new one. They
are locked with Supabase's secret key: if that key changes, set new ones too. Another shop can use the same username.

Supabase keeps a username as an email: `downtown` of the shop `olive` is `downtown@olive.login`. It is no mailbox, and nobody
needs to know it. A login with a real email from before keeps working, until you change it to a username.

**Keep me signed in** on the sign-in page is ticked at first: that phone or computer stays signed in until **SIGN OUT**. Without
the tick, closing the tab signs them out.

Without super admin: add the user in Supabase (**Authentication → Users → Add user**, with **Auto Confirm User**), with the email
as above, then say who it is in the SQL Editor:
```sql
select public.set_user_role('owner@olive.login',    'owner',  'olive');              -- every branch of olive
select public.set_user_role('downtown@olive.login', 'branch', 'olive', 'downtown');  -- one branch of olive
select public.set_user_role('old@olive.login',      null);                          -- no access
```
A change applies at that person's next sign-in, or within 15 minutes if they are signed in. The staff sign in at
`<slug>.rately.com/#/login` (or by tapping the mark under the rating form twice), and only to their own shop.

The shop's pages: `/#/dashboard` with its tabs `/tables` (with live tables on), `/reviews`, `/follow-up`, `/calendar`,
`/customers`, `/ai-reports`, `/branches`; `/#/settings` with `/branches`, `/questions`, `/effects`, `/reviews-page`
(`src/core/routes.js`). An address on its own opens nothing: the database checks every request.

## The look of a shop
**A shop without a folder** in `tenants/` gets its colours, lettering, name and logo from super admin (**Rating page →
Look**). They colour its rating page, reviews page, sign-in and dashboard.

**A shop with its own folder** (`tenants/<slug>/`, see `tenants/README.md`) has a design of its own, coded there. Guests
always see that design. The ready colour sets and the colours in super admin then change only its **dashboard**; its
name and logo can still be changed there.

**Dark / Light** (super admin only) shows any design in its other side: BLEND's is dark, its other side is the light
coffee of the dashboard. Guests have no button for it. The dashboard has both sides anyway, with its sun / moon button.

## Branches
Every review belongs to a branch. The plain address of a shop is its main branch; another branch has a link name, e.g.
`downtown`: `https://olive.rately.com/?branch=downtown`. An address without a type opens the in-house rating page.

A shop has **two QR codes a branch**, one for in-house and one for takeaway / delivery (`?type=inhouse` / `?type=takeaway`),
or **one**: the button is in super admin → **Branches**, with the two names. The second code first asks the guest "How did you get your
order?", **Takeaway** or **Delivery**, and then opens the same rating page; a switch at that button turns the question off for a
shop that doesn't deliver. The dashboard, the exports, the AI reports and the Telegram alerts show which one it was. **QR codes** there, and **DOWNLOAD QR** in the shop's Settings, give a
print-ready image with the shop, the branch and the order type.

A closed branch's QR code tells customers it isn't taking ratings; its reviews and logins stay. Deleting a branch deletes
its reviews too; both can be restored for 14 days. The main branch, and a branch that still has a login, can't be deleted.

## Live tables
A QR code on every table, and the shop's own floor in its dashboard: a table lights up in the mood of its guests the
moment they rate, so the team can go there while they are still sitting.

**Switch it on** in super admin: the shop's **Tables → Show it in the shop's dashboard**, and choose one of the four
designs: **Plan** (seen from above), **Model**, **Lamps** (for restaurants) or **Café lamps** (for coffee shops). Without it
the shop has no Tables page. Switching it off hides the page again and keeps the floors.

**Draw the floor of each branch** in super admin, **Tables → Draw the tables** (before the page is switched on too, so the shop
gets it ready made). The owner and the managers can change it later in their dashboard, **TABLES → EDIT TABLES**:
1. Add round, square and long tables, walls, a counter, sofas, doors, windows, plants and labels (a tap, or drag them onto
   the plan), and put each where it stands in the shop. Every table has a name or number, its seats and its shape.
2. **Tables outside** (with nothing chosen on the plan) adds an outdoor area behind the top wall. Set how deep it is, and a
   low wall or a glass one between. Drag a table through the wall, or press **MOVE OUTDOOR**; it keeps its QR code. Put a
   door in that wall too. Switched off (in winter, say), its tables are hidden and come back with it.
3. **SAVE CHANGES**. Until then the team sees the floor as it was. When somebody else saved it meanwhile, it asks whose stays.
4. **QR CODES** on the Tables tab shows every table's code, to download one by one or all in a ZIP file: pictures of the code
   alone, named after their table (`Table 5.png`). Super admin has them too (**Tables**). A table's code stays the same when the table is moved, renamed
   or given other seats. Once a table is deleted, a rating from its old code still counts, just without a table.

**What the team sees:** the room and the outdoor area in one picture, each with its own counts. Guests of one table who rate within 5 minutes of each other are averaged, and 10 minutes after
the last rating the table is neutral again. Each floor can have other times, or tables that **stay until new guests rate**
(EDIT TABLES, with nothing chosen on the plan). **THIS WEEK** shows the tables by their last 7 days. The light of the two
designs with lamps (Day, Sunset, Night) follows the clock and can be changed by hand.

The table's name also shows in Reviews, Follow-up, a customer's visits, the exports and the Telegram alerts.

## Questions
A new shop starts with its business type's questions (`TYPES` in `superadmin/lib/choices.js`). In super admin (**Rating page →
Questions**) or the shop's own **Settings → Questions** they are reworded in English and Arabic, given another icon,
reordered, made required or optional, and their **"What was wrong?"** choices edited. Saving shows it on every branch at
once. **ORIGINAL WORDING** goes back to the shop folder's questions (`tenants/<slug>/questions.js`; in super admin: to
those of its business type).

Up to 2 more rated questions can be added (5 in all). They show everywhere the others do: the rating page, dashboard,
charts, exports, AI reports and Telegram. Deleting an added question erases its ratings when you save (it asks first);
owners can only delete one nobody has rated yet.

All shops share the database's question columns: `speed`, `staff`, `coffee` (the third question, whatever it asks)
and the spare `q4`, `q5`. A shop's `questions.js` uses only the first three keys; the build stops otherwise.

A shop's own design can have a small figure standing on each question, like BLEND's drawn couple, and its own wall,
card and pictures around it (`tenants/<slug>/figures.js`).

**Boxes under the questions:** "What was your order?", "Tell us more", name and phone, plus boxes of the shop's own. Each
can be reworded, hidden or made required. Name and phone appear once a customer rates the last question. After a low rating
(`LOW_RATING_MAX` ★ or less) the line under them asks to make it right, otherwise it is the shop's own line (super admin →
**Rating page → Words**, where the button and the thank-you page are worded too).

**"What was wrong?"** opens under a question with choices rated `LOW_RATING_MAX` ★ or less; its last choice, "Other",
takes the customer to "Tell us more".

## Effects: background lines and falling pictures
In super admin (**Rating page → Effects**) or the shop's **Settings → Effects**.

**Background lines:** fine lines behind the rating card, in the palette's `--accent-soft`: **None**, **Classic**,
**Both corners**, **Sunrise**, **Frame**, **Double lines** or **Hanging**, and how strong (20% to 100%). The designs
are in `src/effects/lines.js`.

**Falling pictures:** pictures that fall gently over the rating form: **Off**, one or two themes of the shop's own
(`tenants/<slug>/effect.js`; BLEND's are its coffee beans and cups, and drawings in **Black & white**; each picture is
switched on or off), **Winter**, **Autumn**, **Ramadan & Eid** or **Spring**, and how many: Subtle, Normal or Lively.

The pictures never block a tap, stop on the thank-you screen, pause in a background tab and calm down for visitors who
ask their phone for less motion. When the effect is off its code isn't downloaded. The shared themes are in
`src/effects/themes.js`, their pictures in `src/effects/icons/`.

## Reviews page
`/reviews/` (the old `/#/reviews` still works): one page per shop (every branch together). It is the only page Google may show:
the rating page, sign-in and dashboard say `noindex`. The average rating and how the stars split, "Earned by our
guests" (three badges counted from the real reviews), the comments the shop picks, and a button to rate a visit.
Nothing a customer wrote appears until the owner picks it in **Settings → Reviews page**, with the name shown with it (left
empty, one of the names in `tenants/<slug>/reviewsPage.js`, always the same for that comment). The numbers come from
`public_reviews_summary()`, which hands out only totals and the picked comments, never phone numbers. The page can be
reworded there or in super admin; only super admin opens it: it starts closed (its link then opens the rating page). Its link has a QR code and a print-ready card.

## AI reports
Reports in the dashboard's **AI REPORTS** tab, written by themselves at 9:00 in each shop's time zone:
- **Every Monday:** last week, for each branch.
- **On the 1st:** last month, for each branch and, with 2+ branches, an overview of the whole shop comparing them.

| Account | Reads |
|---|---|
| Manager | their branch's weekly and monthly reports |
| Owner, 2+ branches | the monthly report of the whole shop |
| Owner, 1 branch | that branch's weekly and monthly reports |
| Custom, with AI reports switched on | the same as a manager (one branch) or an owner (every branch) |
| Super admin | everything but what guests wrote |

One printable page each, in lists: what to fix first; each finding with its proof, what to do about it and a goal; the key
figures; the averages by order type and hour (or by branch), red where it went down; how last time's suggestions did (better, no change, worse:
from the second new report on); and what guests keep saying. The database counts every number (`ai_report_stats()`) and only calls a change
a change when it is larger than chance; OpenAI only writes the words, and the server checks its quotes.

In super admin a report can be made now (a shop → **Reviews → AI reports → Make a report**: the last full week or month, and it shows who reads each one) and a failed one tried again;
**Preview** there writes one of this week so far, for you only: it isn't saved, the shop doesn't see it, and its cost (less
than a cent) isn't counted in **AI use**;
the switch is in **AI use** and in the shop's **Alerts and AI**. Off, or for a shop that isn't active, nothing is
sent to OpenAI; reports already written stay. What a good report should find: `supabase/ai-report-prompt.md`; how they are
written: the top of `supabase/functions/ai-report/index.ts`.

## Telegram alerts
A rating with few stars sends a message to Telegram, with **WhatsApp <name>** and **Mark as contacted** under it. One
Rately bot serves every shop.

Set up once:
1. Make the bot with @BotFather. In the SQL Editor (the token is a password: type it there, never in a file):
   `select public.telegram_set_bot('123456789:AAH...', 'RatelyBot');`
2. Deploy `telegram-webhook` (see "Server functions"), then open super admin → **System health**: that connects the bot. It
   does so each time, and so does every test alert; if **Mark as contacted** can't work, they say why.

**The shop's group** gets the low ratings of every branch. In super admin, the shop's **Alerts and AI → Link a
group** gives a code; someone in the group adds the bot and sends `/link CODE` there (it works once, for 24 hours). The
bot answers "✅ Linked". There you also choose from how many stars an alert goes out, switch alerts off, or send a test.

**One branch's own alerts:** **Branches → Telegram** has two boxes, the **user ID** of a person and the **chat ID** of a
group. Whoever is filled in gets that branch's low ratings, besides the shop's group. To find the numbers, send `/id` to
the bot (in the group for its chat ID): it answers both. A person must press **Start** in the bot first: Telegram
doesn't let a bot write to someone who never did.

An alert that couldn't be delivered is sent again by itself and shows under "Needs attention" and in System health.

## Dashboard speed
The browser never downloads every review. The database (`supabase/dashboard.sql`) adds up, searches, filters, sorts
and counts, and sends only the totals and the rows on screen: `dashboard_stats()` (Overview, Branches, the picker),
`dashboard_reviews()` and `dashboard_review_rows()` (Reviews; exports read 1,000 at a time), `dashboard_followup()`,
`dashboard_customers()`, `dashboard_tables()` (Tables). The browser keeps what it loaded
(`src/admin/dashboard/lib/queryCache.js`); signing out or another account clears it. The Calendar counts a month the same
way in `src/admin/dashboard/lib/summary.js`: change one, change the other.

## Security
**Built in:**
- The database decides who sees and changes what. Every row belongs to a shop and every request names its shop; staff
  see only their own shop. Customers can only add a rating, and nobody can change its stars, comment, contact, branch or
  time afterwards. Ratings are limited per phone and per branch, and a shop in setup or suspended takes none.
- The super admin has no direct way to the data: it goes through the database's own functions (`superadmin_…`), which
  check the account, its role, the 6-digit code and the device first, and write every change in the Activity log. What
  guests wrote is never shown there; their phone numbers only to full control.
- The logins say only "Wrong username or password" (super admin: "Wrong email or password"), and a shop's waits 1 minute after 5 wrong tries in a row; Supabase Auth
  adds its own limits. In super admin 5 wrong backup codes close them for 15 minutes, and an admin is signed out after 30
  minutes without doing anything (changeable in **Admins → Sessions**). A shop's login is signed out after 7 days without
  opening the dashboard (the sign-in hook, step 4).
- Every site carries a **Content Security Policy** (`vite.config.js`): only its own scripts, its Supabase project and
  the web fonts. Sites refuse to run inside another site's frame.
- Exports are safe to open: the CSV neutralises spreadsheet formulas, the PDF shows review text as plain text.
- New passwords need at least 12 characters.
- Server keys (Supabase's secret key, OpenAI's key, the Telegram token) are only in Supabase, never in the sites.

**Per project:** set-up steps 4 to 7 (sign-in hook, no sign-ups, password rules, 15-minute tokens, TOTP).

## How long things are kept
| What | How long |
|---|---|
| Reviews | 1 year, or what the shop's **Settings → Data** says (6 months to Forever). Older ones are deleted every night for good |
| Reviews you clear, a branch you delete | can be restored for 14 days |
| Backups | 14 nights |
| A deleted shop | 30 days, then erased for good |
| Activity log | 2 years |

## Backups
Every night the database copies each shop (its details, branches, settings, floors, alerts, logins and what was deleted),
also with **Back up now**. **Restore a shop** (**Database & storage**, or the shop's **Settings → Data**) puts one shop back as
it was on a night you pick; the other shops aren't touched.

These copies are inside the same database. Against losing the whole project, keep Supabase's own daily backups (**Database →
Backups**, on a paid plan) or download the database yourself from time to time.

## Building and hosting
`npm run build` makes one complete site per folder in `dist/`:
- `dist/admin/` for `admin.rately.com`
- `dist/<slug>/` for `<slug>.rately.com` when `tenants/<slug>/` exists, `dist/_template/` for every other shop

`deploy/nginx.conf.example` does exactly that on nginx, with one wildcard certificate (`*.rately.com`), long caching
for `assets/` and the security headers. Each site also has a `_headers` file for hosts that read it (Netlify,
Cloudflare Pages). A shop made in super admin works at once; it needs a new build only when it gets its own folder.
Then build and upload the super admin too: it shows the shops' designs.

## Moving BLEND into Rately
1. On the test project, run the set-up with a copy of BLEND's data and check BLEND at its new address.
2. On the production server: copy BLEND's live database to it (Supabase's guide to moving a project: roles, schema
   and data, the accounts included, so passwords keep working), then run `001` to `009`. The proxy in front of Supabase
  has to write `X-Real-IP` itself and drop a visitor's own `CF-Connecting-IP` and `X-Forwarded-For`: the limit per internet
  address trusts them. 001 makes the existing data
   shop #1, `blend`; its admin accounts become its owners. Then make yourself super admin (set-up step 3) and finish
   steps 4 to 11 there. In super admin, fill in BLEND's owner, price and first payment.
3. Telegram: the bot and group BLEND already used carry over; deploy `telegram-webhook` on the new server and open
   System health once.
4. Point `blend.rately.com` at the server, then redirect BLEND's old address to it, keeping everything after the
   domain (`return 301 https://blend.rately.com$request_uri;` in `deploy/nginx.conf.example`), so every printed QR
   code, with its `?branch=` and `?type=`, keeps working.

## Keeping a free Supabase project awake
Supabase pauses a free project after about a week without requests. `.github/workflows/keep-awake.yml` asks it one
harmless question every 3 days. It needs two repository secrets on GitHub, `SUPABASE_URL` and `SUPABASE_ANON_KEY`
(**Settings → Secrets and variables → Actions**), and runs only from the repository's default branch. Not needed on a
paid plan or your own server.

## Trying it with test data
On the test project: `supabase/test-data.sql` adds the same 1,000 made-up reviews over 90 days to every active shop, and
`supabase/remove-test-data.sql` deletes exactly those (they carry a hidden test device id). Don't use **Clear reviews** for
that: it clears by date, real reviews included.

## Folder map
```
index.html                     page shell of a shop site (title, favicon and fonts from the shop's brand.js)
vite.config.js                 picks the shop folder (VITE_SHOP), checks it, writes the security policy
scripts/build.mjs              npm run build: every shop folder + the super admin into dist/
scripts/new-shop.mjs           npm run new-shop <slug>
tenants/                       each shop's design and starting words (tenants/README.md)
  blend/                       BLEND's
  _template/                   for every shop without a folder: neutral, coloured in super admin
superadmin/                    admin.rately.com (npm run dev:admin)
  App.jsx, main.jsx            start-up and which page is open
  signin/                      password, the 6-digit code, backup codes, the first time's QR code
  frame/                       the menu, the top bar, the search (Ctrl K), night colours
  pages/                       Overview, Shops, Customers, Billing, AI use, System health, Database, Activity, Admins, Account
  shop/                        one shop: its panel, its parts, and the live preview of its rating page
  new/                         the five steps of a new shop
  popups/                      payments, logins, branches, QR codes, messages, restore…
  ui/, styles/                 its own building blocks and style sheets
  lib/                         no screens: api.js (the only file that talks to the server), data.js, session.js,
                               choices.js (business types, countries, colour sets, prices), errors.js…
marketing/                     rately.com (marketing/README.md)
ateradev/                      Atera Dev's own website, on its own domain (ateradev/README.md)
supabase/
  schema.sql, roles.sql, dashboard.sql   the rating site's tables, rules and dashboard numbers (run first)
  migrations/001_shops.sql               shops: every row belongs to one; the roles; the sign-in hook
  migrations/002_ai_reports_shops.sql    AI reports for every shop (numbers, saved reports, hourly schedule)
  migrations/003_telegram_shops.sql      Telegram alerts from one Rately bot, for a shop and for one branch
  migrations/004_superadmin.sql          new shops' main branch, payments, the list of shops
  migrations/005_superadmin_shops.sql    admins, the activity log, and saving everything of a shop
  migrations/006_superadmin_numbers.sql  the numbers of every page
  migrations/007_superadmin_health.sql   backups and restoring, failures, health, the nightly jobs
  migrations/008_tables.sql              live tables: each branch's floor, and the table a rating came from
  migrations/009_live.sql                new ratings reach a dashboard at once, each shop on its own private channel
  functions/, telegram-webhook/          the four server functions
  test-data.sql, remove-test-data.sql    made-up reviews for a test project
deploy/nginx.conf.example      the web server: which address serves which dist/ folder
.env.example                   Supabase URL + key, main address, the shop to show locally (copy to .env)
.github/workflows/keep-awake.yml   every 3 days: one request, so a free Supabase project isn't paused
src/                           the shops' own site
  main.jsx, App.jsx            start-up: finds the shop by its address, then the rating page or the owner area
  config/                      app-wide settings: settings.js (low-rating limit, ratings per hour, effect themes),
                               pages/limits.js (text limits); README.md
  errors/                      every error message (messages.js) and the checks that tell which error it was
  core/                        no screens: talks to Supabase and formats data
    shop.js                    the shop this address opens (its id goes with every request)
    brand.js, siteLook.js      its name; its saved look, put over the folder's colours at start-up
    look.js, tones.js, colours.js   a look's six colours, its dark and light side, and every colour made from them
    words.js, orderTypes.js    the rating page's own words; one or two QR codes a branch, takeaway or delivery
    supabase.js, env.js, rest.js   the connection (from .env)
    auth.js                    sign in / out, the account's role
    loginPages.js              the pages a custom login can have
    usernames.js               a username, and the email Supabase keeps it as
    keepSignedIn.js            "Keep me signed in": where the browser keeps the sign-in
    routes.js                  the page addresses and old-link forwarding
    reviews.js, aiReports.js, branches.js, siteSettings.js, pages.js, questions.js, fields.js, effect.js,
    tables.js, floors.js, qrCard.js, files.js, zip.js, format.js, publicUrl.js, useHashRoute.js
  ui/                          building blocks: AppBar, Card, Divider, Icon, StarRow, Splash, ErrorBoundary, styles/
  customer/                    the rating page "/" and reviews page "/reviews/" (components/, lib/)
  effects/                     the falling pictures (FallingLayer, themes.js, icons/) and background lines (LineArt, lines.js)
  floor/                       live tables: what is on a floor (floor.js), its four drawings (scene.js, scene.css), and the
                               drawing board of the dashboard and the super admin (editor/)
  admin/                       the owner area: login/, shell/ (menu, theme, popup), settings/ (one section per
                               address), dashboard/ (tabs/: overview, tables, reviews, followup, calendar,
                               customers, branches, ai), exports/ (CSV, PDF)
```

Import rules: `customer/` and `admin/` don't import from each other (except the card and the "Sorry!" screen both show, and
the reviews page's numbers), and inside `admin/` the `dashboard/` and `settings/` folders don't either; what both need lives
in `shell/`, `exports/`, `core/`, `ui/`, `effects/` or `floor/`. The super admin uses only `src/core/`, `src/config/`,
`src/effects/`, `src/floor/` and `src/errors/database.js`. `marketing/` shares nothing.

## Where to change things
- A shop, its colours, words, questions, effects, branches, live tables, logins, payments, AI reports and Telegram: super
  admin (no code changes).
- A shop's own coded design: its folder in `tenants/` (then build and upload it, and the super admin).
- The business types new shops start from, countries, ready colour sets: `superadmin/lib/choices.js`.
- When a rating counts as low (Follow-up, "What was wrong?", the line under name and phone): `LOW_RATING_MAX` in
  `src/config/settings.js`.
- What the AI reports say and how: the top of `supabase/functions/ai-report/index.ts`.
- A page's layout: the `.css` file next to it (colours stay in the shop's `palette.css`).
