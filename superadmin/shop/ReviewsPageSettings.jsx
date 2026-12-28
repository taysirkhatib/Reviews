import { TEXT_MAX } from "../lib/choices";
import { useDays, useSummary } from "../lib/data";
import { today } from "../lib/days";
import { everyDay, reviewsUrl } from "../lib/shops";
import { plural } from "../lib/text";
import { openReviewsCode } from "../popups/Codes";
import { Field, Input, Toggle } from "../ui/Form";
import { Card, IconButton } from "../ui/Parts";
import { copy } from "../ui/Qr";
import { changedBy, Editor, useDraft, useSettings } from "./draft";
import { Phone, RatingPage, ReviewsPage } from "./Preview";
import { PartHead } from "./parts";

// RATING PAGE > REVIEWS PAGE: the page everybody can open, with the shop's numbers and the comments its owner picked. Which
// ones aren't shown here: what guests wrote stays with the shop
export default function ReviewsPageSettings({ shop }) {
  const { data, settings, waiting } = useSettings(shop);
  return (
    <>
      <PartHead shop={shop} section="reviews">
        {changedBy(data?.changed.reviews)}
      </PartHead>
      {waiting || <PageEditor shop={shop} settings={settings} at={data.now} picks={data.picks || 0} />}
    </>
  );
}

const PARTS = ["enabled", "heading", "showBadges", "showComments", "ctaTitle", "ctaText", "ctaButton"];
const partsOf = (page) => Object.fromEntries(PARTS.map((part) => [part, page[part]]));

function PageEditor({ shop, settings, at, picks }) {
  const draft = useDraft({
    shop,
    part: "reviews",
    saved: partsOf(settings.reviews_page),
    at,
    send: (page) => ({ reviews_page: page }),
    problem: (page) => ([page.heading, page.ctaTitle, page.ctaButton].some((text) => !text.trim()) ? "A title or the button has no words" : ""),
  });
  const { v: page, set } = draft;
  const days = useDays(shop).data;
  const asked = useSummary(shop, "2000-01-01", today(), "all").data?.questions || {};
  const best = settings.questions
    .filter((q) => asked[q.key]?.[1])
    .map((q) => ({ name: q.short || q.label, avg: asked[q.key][0] / asked[q.key][1] }))
    .reduce((top, q) => (!top || q.avg > top.avg ? q : top), null);
  const link = reviewsUrl(shop);
  const text = (part, max) => <Input maxLength={max} value={page[part]} onChange={(v) => set({ [part]: v })} />;
  return (
    <Editor
      draft={draft}
      preview={
        <Phone look={settings.look} effect={page.enabled ? { ...settings.effect, theme: "off" } : settings.effect} slug={shop.slug} plain={page.enabled}>
          {/* switched off, its link opens the rating page (src/App.jsx) */}
          {page.enabled ? (
            <ReviewsPage page={page} look={settings.look} name={shop.name} rows={everyDay(days?.rows || [], "all")} best={best} picks={picks} />
          ) : (
            <RatingPage settings={settings} name={shop.name} />
          )}
        </Phone>
      }
    >
      <Card title="Public reviews page">
        <Toggle on={page.enabled} title="Open to everyone" onChange={(enabled) => set({ enabled })} />
        <p className="code">
          <code>{link.slice(8)}</code>
          <IconButton icon="copy" label="Copy the link" onClick={() => copy(link)} />
          <IconButton icon="qr" label="Its QR code" disabled={!settings.reviews_page.enabled} onClick={() => openReviewsCode(shop)} />
        </p>
        <Field label="Title">{text("heading", 60)}</Field>
        <Toggle on={page.showBadges} title="Earned by our guests" text="Three badges counted from the real reviews" onChange={(showBadges) => set({ showBadges })} />
        <Toggle on={page.showComments} title="Top comments" text={`${plural(picks, "comment")} shown. Only the owner sees and picks them.`} onChange={(showComments) => set({ showComments })} />
      </Card>
      <Card title="The invitation at the end">
        <div className="grid2">
          <Field label="Title">{text("ctaTitle", 60)}</Field>
          <Field label="Button">{text("ctaButton", 30)}</Field>
        </div>
        <Field label="Text">{text("ctaText", TEXT_MAX)}</Field>
      </Card>
    </Editor>
  );
}
