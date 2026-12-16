import { useEffect, useRef, useState } from "react";
import { BRAND } from "../config/brand";
import { publicUrl } from "../core/publicUrl";
import { PAGES } from "../core/pages";
import { REVIEWS_PAGE } from "../core/routes";
import { isConfigured } from "../core/env";
import { branchCodeFromUrl, lookupBranch } from "./lib/branch";
import { getDeviceId } from "./lib/device";
import { submitFeedback } from "./lib/submitFeedback";
import { FEEDBACK_LEVELS } from "../config/pages/feedbackPage";
import { MESSAGE_MAX, MESSAGE_MIN } from "../config/pages/limits";
import { FEEDBACK, FEEDBACK_AR } from "../errors/messages";
import LangSwitch from "./components/LangSwitch";
import { langProps, useLanguage } from "./lib/language";
import "./FeedbackPage.css";


// The reviews page and the rating page, for the same branch as this page (?branch= stays).
const reviewsLink = () => `${window.location.pathname}${window.location.search}${REVIEWS_PAGE}`;
const ratePageLink = () => `${window.location.pathname}${window.location.search}`;

const Bulb = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
  </svg>
);
const Alert = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12zM12 8v4M12 15.5h.01" />
  </svg>
);
const Plane = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />
  </svg>
);

const Check = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

// One step of the slider. A step that isn't showing can't be reached with Tab or a screen reader.
function Step({ active, className = "", children, ...rest }) {
  return (
    <section className={`fb-step ${className}`} aria-hidden={!active} {...(active ? {} : { inert: "" })} {...rest}>
      {children}
    </section>
  );
}

// SUGGESTIONS & COMPLAINTS (/#/feedback, ?branch=<code> for a branch): pick Suggestion or Complaint, write it,
// optionally say how much it matters, send. Three steps that slide. The first is calm (champagne buttons); once
// a guest picks one, it lights up and the next steps take its colour (--suggestion / --complaint in palette.css). Words and the on / off switch are in
// Settings > Feedback page (src/core/pages.js); messages show in the dashboard's FEEDBACK tab.
// EN | AR (top-right, config/language.js): switches every step to Arabic (the wording an admin sets has an
// Arabic twin, …Ar, in Settings > Feedback page); the company name and the script lines stay as they are.
// A level and the kind are saved in English either way, so the dashboard reads the same.
export default function FeedbackPage() {
  const page = PAGES.feedback;
  const { lang, setLang, words: allWords } = useLanguage();
  const lines = lang === "ar" ? FEEDBACK_AR : FEEDBACK;
  // the page's own wording (Settings > Feedback page) in the chosen language
  const say = (key) => (lang === "ar" && page[`${key}Ar`]) || page[key];
  const [branchCode] = useState(branchCodeFromUrl);
  const branchLookup = useRef(null);
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState(null);
  const [text, setText] = useState("");
  const [level, setLevel] = useState(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState(""); // a key of FEEDBACK / FEEDBACK_AR, so it follows the language
  const textBox = useRef(null);
  const sendId = useRef(null); // one id per message, kept for retries (no duplicates)
  const pickTimer = useRef(null);

  useEffect(() => {
    if (branchCode && isConfigured) branchLookup.current = lookupBranch(branchCode);
    return () => clearTimeout(pickTimer.current);
  }, [branchCode]);

  useEffect(() => {
    const before = document.title;
    document.title = `${BRAND.title.split(" | ")[0]} | ${page.heading}`;
    return () => {
      document.title = before;
    };
  }, [page.heading]);

  const isComplaint = kind === "complaint";
  const kindKey = kind || "suggestion";
  const words = allWords[kindKey];
  const levels = FEEDBACK_LEVELS[kindKey];
  // a level as the guest reads it (the English words are what gets saved)
  const levelText = (label, i) => (lang === "ar" && allWords.levels?.[kindKey]?.[i]) || label;
  const ok = text.trim().length >= MESSAGE_MIN;

  function pick(value) {
    if (value !== kind) {
      setLevel(null);
      sendId.current = null;
    }
    setKind(value);
    setMessage("");
    clearTimeout(pickTimer.current);
    pickTimer.current = setTimeout(() => {
      setStep(1);
      // the keyboard opens once the box has slid in (a phone may not show it; then a tap does)
      setTimeout(() => textBox.current?.focus({ preventScroll: true }), 620);
    }, 280);
  }

  function startOver() {
    setKind(null);
    setText("");
    setLevel(null);
    setMessage("");
    sendId.current = null;
    setStep(0);
  }

  async function send() {
    if (!ok || sending) return;
    if (!isConfigured) return setMessage("notConnected");
    setSending(true);
    setMessage("");
    let branchId = null;
    if (branchCode) {
      let found = await branchLookup.current;
      if (found?.status === "error") found = await (branchLookup.current = lookupBranch(branchCode));
      if (found?.status !== "open") {
        setSending(false);
        return setMessage(
          found?.status === "closed" ? "branch_closed" : found?.status === "unknown" ? "unknown_branch" : "sendFailed"
        );
      }
      branchId = found.id;
    }
    if (!sendId.current && window.crypto?.randomUUID) sendId.current = window.crypto.randomUUID();
    const { error, limit } = await submitFeedback({
      ...(sendId.current ? { id: sendId.current } : {}),
      kind,
      message: text.trim(),
      level,
      ...(branchId ? { branch_id: branchId } : {}),
      device_id: getDeviceId(),
    });
    setSending(false);
    if (error) return setMessage(FEEDBACK[limit] ? limit : "offline");
    setStep(2);
  }

  if (!page.enabled) {
    return (
      <main className="fb">
        <LangSwitch lang={lang} onChange={setLang} />
        <p className="fb-off" {...langProps(lang)}>
          {allWords.pageOff}
          <a href={ratePageLink()}>{allWords.rateInstead}</a>
        </p>
      </main>
    );
  }

  const tile = (value, label, sub, Icon) => (
    <button
      type="button"
      className={`fb-tile ${value}${kind === value ? " on" : ""}`}
      aria-pressed={kind === value}
      onClick={() => pick(value)}
    >
      <span className="fb-tile-icon">
        <Icon />
      </span>
      <span className="fb-tile-text">
        <b>{label}</b>
        <span>{sub}</span>
      </span>
      <svg className="fb-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m9 6 6 6-6 6" />
      </svg>
    </button>
  );

  return (
    <main className={["fb", kind, step > 0 && "writing"].filter(Boolean).join(" ")}>
      <header className="fb-head">
        <div className="fb-top">
          <button
            type="button"
            className="fb-back"
            aria-label={allWords.back}
            onClick={() => setStep(0)}
            style={{ opacity: step === 1 ? 1 : 0, pointerEvents: step === 1 ? "auto" : "none" }}
            tabIndex={step === 1 ? 0 : -1}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
          <div className="fb-name">
            {BRAND.logo ? (
              <img className="fb-logo" src={publicUrl(BRAND.logo)} alt={BRAND.name} />
            ) : (
              <b className="fb-brand">
                {BRAND.name}
                {BRAND.mark && <sup>{BRAND.mark}</sup>}
              </b>
            )}
            {BRAND.subtitle && <small>{BRAND.subtitle}</small>}
          </div>
          <LangSwitch className="in-row" lang={lang} onChange={setLang} />
        </div>
        <div className="fb-progress" role="img" aria-label={`Step ${Math.min(step + 1, 3)} of 3`}>
          {[0, 1, 2].map((k) => (
            <span key={k}>
              <span style={{ width: k <= step ? "100%" : "0%" }} />
            </span>
          ))}
        </div>
      </header>

      <div className="fb-window">
        <div className="fb-track" style={{ transform: `translateX(${-step * (100 / 3)}%)` }}>
          <Step active={step === 0} className="fb-pick" {...langProps(lang)}>
            <div className="fb-hello" aria-hidden="true" lang="en" dir="ltr">
              Talk to us
            </div>
            <h1>{say("heading")}</h1>
            {say("intro") && <p className="fb-intro">{say("intro")}</p>}
            <div className="fb-tiles">
              {tile("suggestion", say("suggestionLabel"), say("suggestionText"), Bulb)}
              {tile("complaint", say("complaintLabel"), say("complaintText"), Alert)}
            </div>
          </Step>

          <Step active={step === 1} {...langProps(lang)}>
            <span className="fb-kind">
              <i aria-hidden="true" />
              {say(isComplaint ? "complaintLabel" : "suggestionLabel").toUpperCase()}
            </span>
            <h1>{words.ask}</h1>
            <div className="fb-notes-label" id="fb-level-ask">
              {words.levelAsk} <span>{allWords.optionalNote}</span>
            </div>
            <div className="fb-levels" role="group" aria-labelledby="fb-level-ask">
              {levels.map((label, i) => (
                <button
                  type="button"
                  key={label}
                  aria-pressed={level === label}
                  className={level === label ? "on" : ""}
                  onClick={() => setLevel(level === label ? null : label)}
                >
                  <span className="fb-check" aria-hidden="true">
                    {level === label && <Check />}
                  </span>
                  {levelText(label, i)}
                </button>
              ))}
            </div>
            <div className="fb-line">
              <label htmlFor="fb-text" className="fb-hidden">
                {allWords.yourMessage}
              </label>
              <textarea
                id="fb-text"
                ref={textBox}
                value={text}
                maxLength={MESSAGE_MAX}
                placeholder={words.hint}
                onChange={(event) => setText(event.target.value.slice(0, MESSAGE_MAX))}
              />
            </div>
            <div className="fb-meta">
              <span>{ok ? "" : allWords.atLeast(MESSAGE_MIN)}</span>
              <span dir="ltr">
                {text.length} / {MESSAGE_MAX}
              </span>
            </div>
            <button type="button" className="fb-send" disabled={!ok || sending} onClick={send}>
              {sending ? allWords.sending : allWords.submit}
              {sending ? <span className="fb-spin" aria-hidden="true" /> : <Plane />}
            </button>
            <p className="fb-msg" role="alert">
              {message && lines[message]}
            </p>
          </Step>

          <Step active={step === 2} className="fb-done" {...langProps(lang)}>
            {step === 2 && (
              <>
                <span className="fb-sent" aria-hidden="true">
                  <span className="fb-halo" />
                  <svg width="96" height="96" viewBox="0 0 48 48">
                    <circle cx="24" cy="24" r="22" />
                    <path d="m15 24.5 6 6 12-13" />
                  </svg>
                </span>
                <h1 className="fb-late" style={{ "--d": ".35s" }}>
                  {allWords.sent}
                </h1>
                <p className="fb-thanks fb-late" style={{ "--d": ".45s" }}>
                  {say(isComplaint ? "complaintThanks" : "suggestionThanks")}
                </p>
                <div className="fb-script fb-late" style={{ "--d": ".55s" }} lang="en" dir="ltr">
                  Your opinion matters!
                </div>
                {PAGES.reviews.enabled ? (
                  <a className="fb-return fb-late" style={{ "--d": ".65s" }} href={reviewsLink()}>
                    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19 12H6M11 7l-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {allWords.backToReviews}
                  </a>
                ) : (
                  <a className="fb-return fb-late" style={{ "--d": ".65s" }} href={ratePageLink()}>
                    {allWords.rateVisit}
                  </a>
                )}
                <button type="button" className="fb-again fb-late" style={{ "--d": ".75s" }} onClick={startOver}>
                  {allWords.sendAnother}
                </button>
              </>
            )}
          </Step>
        </div>
      </div>
    </main>
  );
}
