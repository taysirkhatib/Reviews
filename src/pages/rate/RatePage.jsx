import { useEffect, useState } from "react";
import AppBar from "../../shared/components/AppBar";
import Card from "../../shared/components/Card";
import CommentBox from "./components/CommentBox";
import ContactBox from "./components/ContactBox";
import Divider from "../../shared/components/Divider";
import Questions from "./components/Questions";
import RateLimited from "./components/RateLimited";
import ThankYou from "./components/ThankYou";
import { LOW_RATING_MAX } from "../../config/settings";
import { QUESTIONS } from "../../config/questions";
import { getDeviceId, nextRatingTime, recordRating } from "./lib/device";
import { submitReview } from "./lib/submitReview";
import { PHONE_PATTERN } from "../../shared/lib/format";
import { isConfigured } from "../../shared/lib/env";
import "../../shared/styles/card.css";
import "./RatePage.css";

// CUSTOMER SCREEN: questions + comment box + (contact box for low ratings) + submit.
// Spam protection: a phone that already sent RATINGS_PER_HOUR ratings this hour sees RateLimited instead.
export default function RatePage() {
  const [answers, setAnswers] = useState({});
  const [comment, setComment] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [limited, setLimited] = useState(() => {
    const until = nextRatingTime();
    return until ? { until } : null;
  });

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
  // Any question rated low asks for contact details.
  const isLow = QUESTIONS.some((q) => answers[q.key] && answers[q.key] <= LOW_RATING_MAX);
  const setAnswer = (key, value) => setAnswers((prev) => ({ ...prev, [key]: value }));

  async function handleSend() {
    if (!answered.length || QUESTIONS.some((q) => q.required && !answers[q.key])) {
      return setMessage("Please rate every question.");
    }
    const cleanPhone = phone.trim();
    if (isLow && cleanPhone && !PHONE_PATTERN.test(cleanPhone)) {
      return setMessage("Please check your phone number, or leave it empty.");
    }
    if (!isConfigured) {
      return setMessage("Supabase isn't connected yet (see .env).");
    }

    setMessage("");
    setSending(true);
    const { error, limit } = await submitReview({
      ...answers,
      device_id: getDeviceId(),
      overall,
      comment: comment.trim() || null,
      contact_name: isLow ? name.trim() || null : null,
      contact_phone: isLow ? cleanPhone || null : null,
    });

    if (limit === "rate_limit_device") return setLimited({ until: nextRatingTime() });
    if (error) {
      setSending(false);
      return setMessage(
        limit === "rate_limit_shop"
          ? "We're receiving a lot of ratings right now. Please try again in a few minutes."
          : "Couldn't send your rating. Please try again."
      );
    }
    recordRating();
    setDone(true);
  }

  if (done) return <ThankYou low={isLow} />;
  if (limited) return <RateLimited until={limited.until} />;

  const extra = QUESTIONS.length + 2; // stagger position after the question rows

  return (
    <Card className="rate">
      <AppBar />
      <div className="script stagger" style={{ "--i": 1 }}>Your opinion matters!</div>
      <Questions answers={answers} onChange={setAnswer} />
      <div className="stagger" style={{ "--i": extra }}>
        <CommentBox value={comment} onChange={setComment} />
      </div>
      {isLow && (
        <ContactBox name={name} phone={phone} onNameChange={setName} onPhoneChange={setPhone} />
      )}
      <button className="btn stagger" style={{ "--i": extra + 1 }} disabled={sending} onClick={handleSend}>
        {sending && <span className="spin" aria-hidden="true" />}
        {sending ? "SENDING…" : "SEND MY RATING"}
      </button>
      <p className="msg" key={message}>
        {message}
      </p>
      <Divider />
    </Card>
  );
}
