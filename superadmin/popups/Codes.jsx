import { useState } from "react";
import { TYPE_MAX } from "../../src/core/orderTypes";
import { change } from "../lib/ask";
import { useShop } from "../lib/data";
import { hostOf, kindsOf, reviewsUrl } from "../lib/shops";
import { readSettings } from "../lib/start";
import { Field, Input, Seg, Toggle } from "../ui/Form";
import { Waiting } from "../ui/Parts";
import { openPopup, Popup, useClose, useWork } from "../ui/Popup";
import { toast } from "../ui/Toast";
import { Phone, RatingPage } from "../shop/Preview";
import { BranchCodes, Code } from "./parts";

// THE QR CODES of a branch and of the reviews page, how many codes each branch has, and the rating page they open
export const openCodes = (shop, branch) =>
  openPopup(
    <Popup title={`${kindsOf(shop).two ? "QR codes" : "QR code"}: ${branch.name}`} no="Close">
      <BranchCodes shop={shop} branch={branch} />
    </Popup>
  );

export const openReviewsCode = (shop) =>
  openPopup(
    <Popup title="The reviews page" no="Close">
      <div className="qrs">
        <Code shop={shop} link={reviewsUrl(shop)} name="Public reviews page" card={{ branchName: "", caption: "SCAN TO SEE OUR REVIEWS", fileName: `${shop.slug}-reviews-qr.png` }} />
      </div>
    </Popup>
  );

export const openKinds = (shop) => openPopup(<Kinds shop={shop} />);
function Kinds({ shop }) {
  const close = useClose();
  const { busy, problem, run } = useWork();
  const [kinds, setKinds] = useState(() => kindsOf(shop));
  const { two, inhouse, takeaway, ask } = kinds;
  const { data } = useShop(shop);
  const bad = two && !(inhouse.trim() && takeaway.trim()) ? "Both codes need a name" : "";
  const save = () =>
    run(async () => {
      const was = kindsOf(shop);
      const next = { two, inhouse: inhouse.trim() || was.inhouse, takeaway: takeaway.trim() || was.takeaway, ask };
      const { error } = await change("superadmin_save", { shop: shop.id, part: "kinds", changes: { order_types: next } });
      if (error) return error;
      close();
      toast("Saved");
    });
  return (
    <Popup title="QR codes of each branch" yes="Save" off={busy || Boolean(bad)} why={bad || problem} onSubmit={save}>
      <Seg
        label="QR codes of each branch"
        value={two}
        onChange={(v) => setKinds({ ...kinds, two: v })}
        options={[
          [false, "One code"],
          [true, "Two codes"],
        ]}
      />
      {two && (
        <>
          <div className="grid2">
            <Field label="First code">
              <Input maxLength={TYPE_MAX} value={inhouse} onChange={(v) => setKinds({ ...kinds, inhouse: v })} />
            </Field>
            <Field label="Second code">
              <Input maxLength={TYPE_MAX} value={takeaway} onChange={(v) => setKinds({ ...kinds, takeaway: v })} />
            </Field>
          </div>
          <Toggle on={ask} onChange={(v) => setKinds({ ...kinds, ask: v })} title="The second code asks: takeaway or delivery?" />
          {ask && data && <GuestView shop={shop} settings={readSettings(shop.slug, data.settings)} mood="how" />}
        </>
      )}
      <p className="soft">Codes that are already printed keep working.</p>
    </Popup>
  );
}

// the rating page as guests see it now, and the screen before it (mood "how")
const GuestView = ({ shop, settings, mood }) => (
  <div className="view">
    <Phone look={settings.look} effect={settings.effect} slug={shop.slug} label="Rating page">
      <RatingPage settings={settings} name={shop.name} mood={mood} />
    </Phone>
  </div>
);
export const openRatingPage = (shop) => openPopup(<RatingPageView shop={shop} />);
function RatingPageView({ shop }) {
  const { data, error } = useShop(shop);
  const settings = data && readSettings(shop.slug, data.settings);
  const [first, setFirst] = useState(false); // the takeaway / delivery code's first screen
  const { two, inhouse, takeaway, ask } = kindsOf(shop);
  return (
    <Popup title={hostOf(shop)} no="Close">
      {settings ? (
        <>
          {two && ask && (
            <Seg
              className="wide"
              label="QR code"
              value={first}
              onChange={setFirst}
              options={[
                [false, inhouse],
                [true, takeaway],
              ]}
            />
          )}
          <GuestView shop={shop} settings={settings} mood={two && ask && first ? "how" : ""} />
        </>
      ) : (
        <Waiting error={error} count={8} />
      )}
    </Popup>
  );
}
