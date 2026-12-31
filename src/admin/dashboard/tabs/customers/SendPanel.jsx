import { useEffect, useRef, useState } from "react";
import Icon from "../../../../ui/Icon";
import { BRAND } from "../../../../core/brand";
import { phoneDigits } from "../../../../core/format";
import Pager from "./Pager";

// SEND MESSAGE (the Customers page's send view): the customers chosen on the list (SEND MESSAGE → tick →
// CONTINUE) are at the side; the owner writes one message, with blanks that fill in for each customer
// ({name}, {branch}, {order}), and sends it one by one: each WhatsApp button opens WhatsApp with that
// customer's own message ready (WhatsApp does the sending, so nothing leaves without the owner pressing send
// there) and the row turns to SENT. The list goes page by page. The message is remembered on this computer.
// recipients: the chosen customers (supabase/dashboard.sql dashboard_customers); onChange: back to the list to change who gets it;
// sent / onSent(key) / onResetSent: the customers WhatsApp was opened for (kept by the Customers page);
// nameOf(id) → branch name.

const DRAFT_KEY = "blend-customer-message";
const BLANKS = [
  ["{name}", "Name"],
  ["{branch}", "Branch"],
  ["{order}", "Usual order"],
];
// {shop} is put in when one is picked: the owner sees the shop's name. The two lists go in the same order.
const TEMPLATES = {
  en: [
    ["Hello", "Hello {name},\n"],
    [
      "Offer",
      "Hello {name}! This week we have a special offer on your {order} at {shop} {branch}. See you soon!",
    ],
    [
      "New launch",
      "Hi {name}, something new just landed at {shop} {branch}. Come taste it this week!",
    ],
    [
      "We miss you",
      "Hi {name}, we haven't seen you in a while. Your {order} is waiting for you at {shop} {branch}.",
    ],
    [
      "Thank you",
      "Thank you {name} for rating us! It means a lot to the whole {shop} team.",
    ],
  ],
  ar: [
    ["مرحبا", "مرحبا {name}،\n"],
    [
      "عرض",
      "مرحبا {name}! عنا عرض خاص هالأسبوع على {order} في {shop} {branch}. نراك قريبًا!",
    ],
    [
      "جديد",
      "أهلا {name}، وصلنا شيء جديد في {shop} {branch}. تعال جرّبه هذا الأسبوع!",
    ],
    ["اشتقنالك", "أهلا {name}، اشتقنالك! {order} بانتظارك في {shop} {branch}."],
    ["شكرا", "شكرا {name} على تقييمك! رأيك بيهمنا كتير."],
  ],
};

const readyMessage = (lang, i) => TEMPLATES[lang][i][1].replaceAll("{shop}", () => BRAND.name);
// Which ready message this is, in either language (-1: the owner's own words)
const readyIndex = (text) => TEMPLATES.en.findIndex((_, i) => ["en", "ar"].some((lang) => readyMessage(lang, i).trim() === text.trim()));

const readDraft = () => {
  try {
    return localStorage.getItem(DRAFT_KEY) || "";
  } catch {
    return "";
  }
};
const saveDraft = (text) => {
  try {
    localStorage.setItem(DRAFT_KEY, text);
  } catch {
    /* private window: the message just isn't remembered */
  }
};

// What {order} becomes for a customer who never typed an order, in the message's language.
const NO_ORDER = { en: "favourite order", ar: "طلبك المفضل" };
const isArabic = (text) => /[\u0600-\u06FF]/.test(text);

// The message for one customer: blanks filled in; a name or branch with nothing to put in disappears cleanly
// ("Hello {name}," with no name → "Hello,"), and a missing order becomes NO_ORDER.
export function personalMessage(text, customer, branchName) {
  const order = customer.usualOrder || NO_ORDER[isArabic(text) ? "ar" : "en"];
  const values = {
    "{name}": customer.name,
    "{branch}": branchName || "",
    "{order}": order,
  };
  return text
    .replace(/\{name\}|\{branch\}|\{order\}/g, (blank) => values[blank] || "")
    .replace(/[ \t]+([,.!?،])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/^[ \t]+|[ \t]+$/gm, "")
    .trim();
}

const initialsOf = (name) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

const SEND_ROWS = 5; // customers per page in the side list

export default function SendPanel({
  recipients,
  onChange,
  sent,
  onSent,
  onResetSent,
  nameOf,
}) {
  const [text, setText] = useState(readDraft);
  const [lang, setLang] = useState(() => (isArabic(readDraft()) ? "ar" : "en"));
  const [page, setPage] = useState(0);
  const box = useRef(null);
  const branchOf = (c) => (c.branchId ? nameOf(c.branchId) : "");

  useEffect(() => saveDraft(text), [text]);

  const ready = Boolean(text.trim());
  const doneCount = recipients.filter((c) => sent.has(c.key)).length;
  const percent = recipients.length
    ? Math.round((doneCount / recipients.length) * 100)
    : 0;
  const first = recipients[0];
  const pages = Math.max(1, Math.ceil(recipients.length / SEND_ROWS));
  const onPage = recipients.slice(page * SEND_ROWS, (page + 1) * SEND_ROWS);

  // a page past the end (fewer customers now) goes back to the last one
  useEffect(() => {
    if (page > pages - 1) setPage(pages - 1);
  }, [page, pages]);

  // the other language: a ready message nobody changed turns into it too; the owner's own words stay
  function speak(next) {
    setLang(next);
    const i = readyIndex(text);
    if (i >= 0) setText(readyMessage(next, i));
  }

  // puts a blank where the cursor is (or at the end)
  function insert(blank) {
    const el = box.current;
    const start = el ? el.selectionStart : text.length;
    const end = el ? el.selectionEnd : text.length;
    setText(text.slice(0, start) + blank + text.slice(end));
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(start + blank.length, start + blank.length);
    });
  }

  return (
    <div className="sm">
      <section className="sm-write panel" aria-label="Your message">
        <div className="sm-block">
          <div className="sm-row">
            <span className="sm-label">Ready messages</span>
            <div
              className="sm-lang"
              role="group"
              aria-label="Language of the ready messages"
            >
              {[
                ["en", "EN"],
                ["ar", "AR"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={lang === value}
                  onClick={() => speak(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="sm-chips" dir={lang === "ar" ? "rtl" : "ltr"}>
            {TEMPLATES[lang].map(([label], i) => (
              <button
                key={label}
                type="button"
                className="sm-chip"
                onClick={() => setText(readyMessage(lang, i))}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="sm-block">
          <label className="sm-label" htmlFor="sm-text">
            Your message
          </label>
          <textarea
            id="sm-text"
            ref={box}
            className="sm-text"
            dir="auto"
            rows={4}
            maxLength={1000}
            value={text}
            placeholder="Hello {name}, …"
            onChange={(e) => setText(e.target.value)}
          />
          <div className="sm-row">
            <div className="sm-chips">
              <span className="sm-label">Add</span>
              {BLANKS.map(([blank, label]) => (
                <button
                  key={blank}
                  type="button"
                  className="sm-chip blank"
                  onClick={() => insert(blank)}
                >
                  <Icon name="plus" size={12} /> {label}
                </button>
              ))}
            </div>
            <span className="sm-count">{text.length}/1000</span>
          </div>
        </div>
        {first && ready && (
          <div className="sm-block">
            <span className="sm-label">
              What {first.name || first.phone} gets
            </span>
            <p className="sm-bubble" dir="auto">
              {personalMessage(text, first, branchOf(first))}
            </p>
          </div>
        )}
      </section>

      <aside className="sm-send panel" aria-label="Chosen customers">
        <div className="sm-progress" aria-live="polite">
          <div className="sm-row">
            <h2>
              Sending to {recipients.length.toLocaleString()}{" "}
              {recipients.length === 1 ? "customer" : "customers"}
            </h2>
            <button type="button" className="lnk" onClick={onChange}>
              CHANGE
            </button>
          </div>
          <div className="sm-row">
            <span className="sm-hint">
              <b>{doneCount.toLocaleString()}</b> of{" "}
              {recipients.length.toLocaleString()} sent
            </span>
            {doneCount > 0 && (
              <button type="button" className="lnk" onClick={onResetSent}>
                CLEAR SENT MARKS
              </button>
            )}
          </div>
          <span className="sm-track" aria-hidden="true">
            <i style={{ width: `${percent}%` }} />
          </span>
          {!ready && (
            <p className="sm-hint">
              Write your message first, then send it to each customer here.
            </p>
          )}
        </div>

        <ul className="sm-list" key={page}>
          {onPage.map((c) => {
            const message = ready ? personalMessage(text, c, branchOf(c)) : "";
            const isSent = sent.has(c.key);
            return (
              <li key={c.key} className={isSent ? "sent" : ""}>
                <span
                  className={`sm-avatar ${c.happy ? "happy" : "unhappy"}`}
                  aria-hidden="true"
                >
                  {c.name ? initialsOf(c.name) : <Icon name="user" size={15} />}
                </span>
                <div className="sm-who">
                  <span className="sm-name">
                    {c.name || "No name"} <bdi>{c.phone}</bdi>
                  </span>
                  {message && (
                    <span className="sm-msg" dir="auto">
                      {message}
                    </span>
                  )}
                </div>
                {ready ? (
                  <a
                    className={isSent ? "tbtn sm-wa done" : "tbtn sm-wa"}
                    href={`https://wa.me/${phoneDigits(c.phone)}?text=${encodeURIComponent(message)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onSent(c.key)}
                    aria-label={`${isSent ? "Sent. Open again" : "Send"} on WhatsApp to ${c.name || c.phone}`}
                  >
                    {isSent ? (
                      <>
                        <Icon name="check" size={15} /> SENT
                      </>
                    ) : (
                      <>
                        <WhatsAppIcon /> SEND
                      </>
                    )}
                  </a>
                ) : (
                  <button
                    type="button"
                    className="tbtn sm-wa"
                    disabled
                    aria-label={`Send on WhatsApp to ${c.name || c.phone}`}
                  >
                    <WhatsAppIcon /> SEND
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <Pager
          page={page}
          pages={pages}
          onPage={setPage}
          label="Chosen customers, pages"
        />
      </aside>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.3z"
      />
    </svg>
  );
}
