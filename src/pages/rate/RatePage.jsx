import { useState } from "react";
import AppBar from "../../shared/components/AppBar";
import Card from "../../shared/components/Card";
import CommentBox from "./components/CommentBox";
import ContactBox from "./components/ContactBox";
import Divider from "../../shared/components/Divider";
import Questions from "./components/Questions";
import ThankYou from "./components/ThankYou";
import { LOW_RATING_MAX } from "../../config/settings";
import { QUESTIONS } from "../../config/questions";
import { submitReview } from "../../shared/lib/api";
import { PHONE_PATTERN } from "../../shared/lib/format";
import { isConfigured } from "../../shared/lib/supabase";
import "../../shared/styles/card.css";
import "./RatePage.css";

// CUSTOMER SCREEN: questions + comment box + (contact box for low ratings) + submit.
export default function RatePage() {
  const [answers, setAnswers] = useState({});
  const [comment, setComment] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  // "Overall" is the rounded average of the answers, known once every question is answered.
  const allAnswered = QUESTIONS.every((q) => answers[q.key]);
  const overall = allAnswered
    ? Math.round(QUESTIONS.reduce((sum, q) => sum + answers[q.key], 0) / QUESTIONS.length)
    : 0;
  // Any question rated low asks for contact details.
  const isLow = QUESTIONS.some((q) => answers[q.key] && answers[q.key] <= LOW_RATING_MAX);
  const setAnswer = (key, value) => setAnswers((prev) => ({ ...prev, [key]: value }));

  async function handleSend() {
    if (QUESTIONS.some((q) => q.required && !answers[q.key])) {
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
    const { error } = await submitReview({
      ...answers,
      overall,
      comment: comment.trim() || null,
      contact_name: isLow ? name.trim() || null : null,
      contact_phone: isLow ? cleanPhone || null : null,
    });

    if (error) {
      setSending(false);
      return setMessage("Couldn't send your rating. Please try again.");
    }
    setDone(true);
  }

  if (done) return <ThankYou low={isLow} />;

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
