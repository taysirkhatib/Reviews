import { Suspense, lazy, useEffect, useRef, useState } from "react";
import AppBar from "../ui/AppBar";
import BranchUnavailable from "./components/BranchUnavailable";
import RateCard from "./components/RateCard";
import CommentBox from "./components/CommentBox";
import ContactBox from "./components/ContactBox";
import OrderBox from "./components/OrderBox";
import Divider from "../ui/Divider";
import Questions from "./components/Questions";
import RateLimited from "./components/RateLimited";
import ThankYou from "./components/ThankYou";
import { LOW_RATING_MAX } from "../config/settings";
import { EFFECT } from "../core/effect";
import { QUESTIONS, isOther } from "../core/questions";
import { branchCodeFromUrl, lookupBranch, orderTypeFromUrl } from "./lib/branch";
import { getDeviceId, nextRatingTime, recordRating } from "./lib/device";
import { submitReview } from "./lib/submitReview";
import { PHONE_PATTERN } from "../core/format";
import { isConfigured } from "../core/env";
import "../ui/styles/card.css";
import { RATE, RATE_AR } from "../errors/messages";
import LangSwitch from "./components/LangSwitch";
import { langProps, useLanguage } from "./lib/language";
import "./RatePage.css";

// the falling effect (Settings > Effects) downloads only when a theme is on
const FallingLayer = lazy(() => import("../effects/FallingLayer"));

// CUSTOMER SCREEN: questions + "What was your order?" + comment box + name and phone (once the last question is rated) + submit.
// Spam protection: a phone that already sent RATINGS_PER_HOUR ratings this hour sees RateLimited instead.
// Branches: a branch QR code opens "/?branch=<code>"; the page shows that branch's name and files the
// rating under it (without ?branch= it goes to the default branch). A closed or unknown branch shows
// BranchUnavailable instead of the form.
// Falling effect: the theme chosen in Settings > Effects falls over the form (not the other screens).
// EN | AR (top-right, config/language.js): switches the form (questions, boxes, send button) to Arabic; the
// header and "Your opinion matters!" stay as they are. Answers are saved the same in both languages.
export default function RatePage() {
  const { lang, setLang, words } = useLanguage();
  const lines = lang === "ar" ? RATE_AR : RATE;
  const [branchCode] = useState(branchCodeFromUrl);
  const [orderType] = useState(orderTypeFromUrl); // in-house / takeaway QR code (config/orderTypes.js), or null
  const [branch, setBranch] = useState(() => (branchCode && isConfigured ? { status: "loading" } : null));
  const branchLookup = useRef(null);
  const [answers, setAnswers] = useState({});
  const [comment, setComment] = useState("");
  const [reasons, setReasons] = useState({}); // "What was wrong?" pick per question key
  const [order, setOrder] = useState(""); // "What was your order?"
  const commentBox = useRef(null); // "Tell us more", where "Other" under "What was wrong?" takes the customer
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(""); // a key of RATE / RATE_AR, so it follows the language
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [limited, setLimited] = useState(() => {
    const until = nextRatingTime();
    return until ? { until } : null;
  });

  // Look the branch up while the customer reads the questions.
  useEffect(() => {
    if (!branchCode || !isConfigured) return;
    branchLookup.current = lookupBranch(branchCode);
    branchLookup.current.then(setBranch);
  }, [branchCode]);

  // The branch to file the rating under: null = the default branch; undefined = can't send now.
  async function branchToSend() {
    if (!branch) return null;
    let found = await branchLookup.current;
    if (found.status === "error") {
      branchLookup.current = lookupBranch(branchCode); // the first try failed (bad signal?): try again
      found = await branchLookup.current;
    }
    setBranch(found);
    return found.status === "open" ? found.id : undefined;
  }

  // Let the phone rate again once its hour is up, even if the page stayed open.
  useEffect(() => {
    if (!limited?.until) return undefined;
    const timer = setTimeout(() => setLimited(null), Math.max(0, limited.until - Date.now()));
    return () => clearTimeout(timer);
  }, [limited]);

  // "Overall" is the rounded average of the questions answered.
  const answered = QUESTIONS.filter((q) => answers[q.key]);
  const overall = answered.length
    ? Math.round(answered.reduce((sum, q) => sum + answers[q.key], 0) / answered.length)
    : 0;
  // Name and phone show once the last question (the last row of stars) is rated.
  const lastRated = QUESTIONS.length > 0 && Boolean(answers[QUESTIONS[QUESTIONS.length - 1].key]);
  // Any question rated low: the contact box asks to make it right (otherwise it offers discounts and offers).
  const isLow = QUESTIONS.some((q) => answers[q.key] && answers[q.key] <= LOW_RATING_MAX);
  const setAnswer = (key, value) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    // rated up out of "low": its "What was wrong?" box goes, and so does its pick
    if (value > LOW_RATING_MAX) {
      setReasons((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };
  const setReason = (key, reason) => setReasons((prev) => ({ ...prev, [key]: reason }));
  // Questions rated low that have "What was wrong?" choices (config/questions.js, Settings > Questions).
  const whyKeys = QUESTIONS.filter(
    (q) => q.reasons?.length && answers[q.key] && answers[q.key] <= LOW_RATING_MAX
  ).map((q) => q.key);
  const pickedReasons = Object.fromEntries(whyKeys.filter((key) => reasons[key]).map((key) => [key, reasons[key]]));
  // "Other" picked: go to "Tell us more" and open the keyboard. It runs inside the tap on "Other", which
  // phones (iPhone especially) need before focus() shows the keyboard, so it must stay synchronous.
  function writeOther() {
    const box = commentBox.current;
    if (!box) return;
    box.focus({ preventScroll: true });
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // One send at a time: a second click in the same instant (before the button turns off) is ignored.
  const sendingNow = useRef(false);
  // This rating's id, kept for every retry so a lost "saved" answer can't make a second copy (submitReview.js).
  // Only https (and localhost) pages can make one; elsewhere the database makes the id as before.
  const reviewId = useRef(null);
  if (!reviewId.current && window.crypto?.randomUUID) reviewId.current = window.crypto.randomUUID();
  async function handleSend() {
    if (sendingNow.current) return;
    sendingNow.current = true;
    try {
      await trySend();
    } finally {
      sendingNow.current = false;
    }
  }

  async function trySend() {
    if (QUESTIONS.some((q) => q.required && !answers[q.key])) {
      const allRequired = QUESTIONS.every((q) => q.required);
      return setMessage(allRequired ? "rateAll" : "rateRequired");
    }
    if (!answered.length) return setMessage("rateOne");
    const cleanPhone = phone.trim().replace(/\s+/g, " "); // the database accepts plain spaces only
    if (cleanPhone && !PHONE_PATTERN.test(cleanPhone)) {
      return setMessage("checkPhone");
    }
    if (!isConfigured) {
      return setMessage("notConnected");
    }

    setMessage("");
    setSending(true);
    const branchId = await branchToSend();
    if (branchId === undefined) {
      setSending(false);
      return setMessage("sendFailed");
    }
    const { error, limit } = await submitReview({
      ...(reviewId.current ? { id: reviewId.current } : {}),
      ...answers,
      ...(branchId ? { branch_id: branchId } : {}),
      device_id: getDeviceId(),
      overall,
      comment: comment.trim() || null,
      // only when filled in, so other ratings still save on a database that doesn't have these columns yet
      ...(Object.keys(pickedReasons).length ? { reasons: pickedReasons } : {}),
      ...(order.trim() ? { order_details: order.trim() } : {}),
      ...(orderType ? { order_type: orderType } : {}),
      contact_phone: cleanPhone || null,
      contact_name: name.trim().replace(/\s+/g, " ") || null,
    });

    if (limit === "rate_limit_device") return setLimited({ until: nextRatingTime() });
    if (limit === "branch_closed" || limit === "unknown_branch") {
      return setBranch({ status: limit === "branch_closed" ? "closed" : "unknown", name: branch?.name });
    }
    if (error) {
      setSending(false);
      return setMessage(limit === "rate_limit_shop" ? "shopBusy" : "sendFailed");
    }
    recordRating();
    setDone(true);
  }

  if (done) return <ThankYou low={isLow} />;
  if (branch?.status === "closed" || branch?.status === "unknown") {
    return <BranchUnavailable closed={branch.status === "closed"} name={branch.name} />;
  }
  if (limited) return <RateLimited until={limited.until} />;

  const extra = QUESTIONS.length + 2; // stagger position after the question rows

  return (
    <>
      <RateCard>
        <LangSwitch lang={lang} onChange={setLang} />
        <AppBar branch={branch ? branch.name || "" : undefined} />
        <div className="script stagger" style={{ "--i": 1 }}>Your opinion matters!</div>
        <div className="rate-form" {...langProps(lang)}>
          <Questions
            lang={lang}
            words={words}
            answers={answers}
            onChange={setAnswer}
            whyKeys={whyKeys}
            reasons={reasons}
            onReason={setReason}
            onOther={writeOther}
          />
          <div className="stagger" style={{ "--i": extra }}>
            <OrderBox value={order} onChange={setOrder} words={words} />
            <CommentBox
              words={words}
              ref={commentBox}
              value={comment}
              onChange={setComment}
              other={Object.values(pickedReasons).some(isOther)}
            />
          </div>
          {lastRated && (
            <ContactBox
              name={name}
              onNameChange={setName}
              phone={phone}
              onPhoneChange={setPhone}
              low={isLow}
              words={words}
            />
          )}
          <button className="btn stagger" style={{ "--i": extra + 1 }} disabled={sending} onClick={handleSend}>
            {sending && <span className="spin" aria-hidden="true" />}
            {sending ? words.sending : words.send}
          </button>
          <p className="msg" key={message}>
            {message && lines[message]}
          </p>
        </div>
        <Divider />
      </RateCard>
      {EFFECT.theme !== "off" && (
        <Suspense fallback={null}>
          <FallingLayer theme={EFFECT.theme} strength={EFFECT.strength} icons={EFFECT.icons} />
        </Suspense>
      )}
    </>
  );
}
