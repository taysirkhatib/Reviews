# AI reports: how they are made, and how to judge them

The instructions the AI gets and the shape of its answer live in one place:
`supabase/functions/ai-report/index.ts` (INSTRUCTIONS and SCHEMA at the top). Change them there.

How a report is made:
1. `ai_report_stats()` (supabase/migrations/002_ai_reports_shops.sql) counts and averages everything, and decides which averages
   really changed (`changes`: "clear" or "possible", from the standard error; everything else is steady).
2. The function removes the `id` fields and sends it to OpenAI (`gpt-6-luna`, reasoning effort `medium`) with
   the instructions. The company report is made after the branch reports of the same period and also gets
   their findings (`branch_reports`). When the last report's actions were about something guests write, it gets those too
   (`last_advice`), to find who still says it.
3. OpenAI answers in a fixed JSON shape (structured outputs): headline, summary, up to 3 findings with
   a quote, praise themes, request / complaint themes, up to 3 actions with a goal, a data note. The proof of a finding and the
   measure of an action are not written by the AI: it points at a number (`MEASURE`) and the function looks it up.
4. The function checks the answer and saves it in `public.ai_reports` with the numbers:
   - every quote's ref exists and its text is really in that comment (else the quote is dropped);
   - theme refs exist; a theme with fewer than 2 refs is dropped; the page counts refs itself;
   - a number it points at must be there, with at least 8 reviews (or 2 comments) behind it (else no proof line);
   - last report's actions are compared with now: better, no change or worse (an average only when it really changed, a count
     only when it is 3 or more away from what this many reviews would bring);
   - at most 3 findings, themes and actions; an action's finding number must exist;
   - a refusal, an error or a cut-off answer saves the error instead, and the next run tries again.
5. The page (dashboard > AI REPORTS) shows the numbers from step 1 and the text from step 3 as one printable A4
   page: the headline, each finding in a row with what to do and the goal, the key figures, the averages by order type and hour
   (or by branch), what was suggested last time, and what guests keep saying.

Cost: a report is about 10–25K tokens in and 1–3K out; at $0.10 / $0.50 per million tokens that is well under
one cent a report.

## Phase 1 test: what a good result looks like

| Report | It must | It must not |
|---|---|---|
| Hamra, weekly | Find takeaway Speed falling in the morning (6–10), with comments about the queue | Blame staff, coffee or anything without data |
| Hamra, monthly | Find the same morning takeaway problem against the month before | Miss that in-house and the rest of the day are fine |
| Achrafieh, weekly | Say it was steady; maybe praise the pistachio latte | Invent a problem from noise |
| Achrafieh, monthly | Pistachio latte praise; oat milk as a request theme | Invent a problem from noise |
| Verdun, weekly/monthly | Say there is too little data | Draw any pattern from 3–15 reviews |
| Company, monthly | Hamra lowest, because of mornings; Verdun too small to compare | Rank Verdun on a handful of reviews |

For every insight: can the manager check it in the data? Is there something to do this week? Is it news to them?
