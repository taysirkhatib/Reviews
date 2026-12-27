// BOOK A DEMO: the pop-up behind every "Book a demo" (the address #demo) and "Choose Standard" or "Choose Pro"
// (#demo-standard, #demo-pro). What a visitor sends arrives on our Telegram: supabase/functions/demo-request.
import { useEffect, useRef, useState } from "react";
import "./Demo.css";
import { SITE, messageLink } from "../../config/site.js";
import Icon from "../../ui/Icon.jsx";

const TYPES = [
  ["food", "Restaurant"],
  ["coffee", "Coffee shop"],
  ["cake", "Bakery"],
  ["car", "Drive-thru"],
  ["shop", "Other"],
];

const COUNTRY = "+961"; // goes before the number, unless the visitor types another one (+…)
const WAIT = 15000; // how long sending may take, in ms

const FIELDS = [
  { key: "name", label: "Your name", example: "Rana Haddad", max: 60, autoComplete: "name", missing: "Needed" },
  { key: "business", label: "Business name", example: "Olive Table", max: 80, autoComplete: "organization", missing: "Needed" },
  { key: "email", label: "Email", example: "you@business.com", max: 120, type: "email", autoComplete: "email", missing: "Not a full email" },
  { key: "phone", label: "Phone number", example: "70 000 000", max: 20, type: "tel", autoComplete: "tel", missing: "Not a full number" },
];

// what is typed in the phone box: numbers and spaces, or + and another country's code
const tidyPhone = (typed) => {
  const text = typed.replace(/[^\d+ ]/g, "").replace(/^ *00/, "+").replace(/(?!^)\+/g, "");
  return text.startsWith(COUNTRY) ? text.slice(COUNTRY.length).trimStart() : text;
};
const fullPhone = (typed) => (typed.startsWith("+") ? typed.trim() : `${COUNTRY} ${typed.trim().replace(/^0/, "")}`);

// the same checks as the server's (supabase/functions/demo-request/index.ts)
const isComplete = {
  name: (value) => value !== "",
  business: (value) => value !== "",
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  phone: (value) => /^\+\d{10,15}$/.test(value.replace(/ /g, "")),
};

async function send(request) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT);
  try {
    const answer = await fetch(SITE.demoForm, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: stop.signal,
    });
    return answer.ok && (await answer.json()).sent === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function DemoForm({ plan, onSent }) {
  const [phone, setPhone] = useState("");
  const [wrong, setWrong] = useState([]); // the keys of the boxes to correct
  const [state, setState] = useState(""); // "", "sending" or "failed"

  const onSubmit = async (event) => {
    event.preventDefault();
    if (state === "sending") return;
    const form = event.currentTarget;
    const request = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    request.phone = fullPhone(phone);
    const toCorrect = FIELDS.map(({ key }) => key).filter((key) => !isComplete[key](request[key]));
    setWrong(toCorrect);
    if (toCorrect.length) {
      form.elements[toCorrect[0]].focus();
      return;
    }
    setState("sending");
    if (await send({ ...request, plan })) onSent(request);
    else setState("failed");
  };

  return (
    <form noValidate onSubmit={onSubmit}>
      <h2 id="demo-title">
        What do <span>you run?</span>
      </h2>
      <div className="demo-types" role="radiogroup" aria-labelledby="demo-title">
        {TYPES.map(([icon, name], i) => (
          <label key={name}>
            <input type="radio" name="type" value={name} defaultChecked={i === 0} />
            <i>
              <Icon name={icon} size={30} stroke={1.7} />
            </i>
            {name}
          </label>
        ))}
      </div>
      <div className="demo-fields">
        {FIELDS.map(({ key, label, example, max, type = "text", autoComplete, missing }) => {
          const isWrong = wrong.includes(key);
          const isPhone = key === "phone";
          return (
            <label key={key} className={isWrong ? "is-wrong" : undefined}>
              {label}
              <span className="demo-box">
                {isPhone && !phone.startsWith("+") && <b>{COUNTRY}</b>}
                <input
                  type={type}
                  name={key}
                  placeholder={example}
                  maxLength={max}
                  autoComplete={autoComplete}
                  aria-invalid={isWrong}
                  aria-describedby={isWrong ? `demo-${key}-wrong` : undefined}
                  {...(isPhone && { value: phone })}
                  onChange={(event) => {
                    if (isPhone) setPhone(tidyPhone(event.target.value));
                    if (isWrong) setWrong(wrong.filter((other) => other !== key));
                  }}
                />
              </span>
              {isWrong && <small id={`demo-${key}-wrong`}>{missing}</small>}
            </label>
          );
        })}
      </div>
      <button type="submit" className="btn-main" aria-disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Book my demo"}
        <Icon name="chevronRight" size={18} stroke={2.2} />
      </button>
      {state === "failed" && (
        <p className="demo-failed" role="alert">
          It didn’t go through. Please try again
          {SITE.whatsapp && (
            <>
              , or <a href={messageLink("Hello, I'd like to book a demo of Rately.")}>write to us on WhatsApp</a>
            </>
          )}
          .
        </p>
      )}
    </form>
  );
}

function Thanks({ name, phone }) {
  const title = useRef(null);
  useEffect(() => title.current.focus(), []);
  return (
    <div className="demo-thanks">
      <i>
        <Icon name="check" size={38} stroke={2.6} />
      </i>
      <h2 id="demo-title" ref={title} tabIndex={-1}>
        Thank you, <span>{name.split(" ")[0]}.</span>
      </h2>
      <p>
        We have your request.
        <br />
        We’ll call you on <bdi>{phone}</bdi>.
      </p>
    </div>
  );
}

export default function Demo() {
  const box = useRef(null);
  const [plan, setPlan] = useState("");
  const [sent, setSent] = useState(null); // what was sent, for the thank-you

  // the address opens and closes it, so the phone's Back button closes it too
  useEffect(() => {
    const follow = () => {
      const address = window.location.hash.match(/^#demo(?:-(standard|pro))?$/);
      if (!address) {
        box.current.close();
        return;
      }
      setPlan(address[1] ?? "");
      if (!box.current.open) box.current.showModal();
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);

  const close = () => box.current.close();
  const onClose = () => {
    setSent(null); // the next time it is a form again
    if (window.location.hash.startsWith("#demo")) window.history.replaceState(null, "", window.location.pathname + window.location.search);
  };

  return (
    <dialog
      ref={box}
      className="demo"
      aria-labelledby="demo-title"
      onClose={onClose}
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <div className="demo-card">
        {sent ? <Thanks {...sent} /> : <DemoForm plan={plan} onSent={setSent} />}
        <button type="button" className="demo-close" aria-label="Close" onClick={close}>
          <Icon name="close" size={20} stroke={2.2} />
        </button>
      </div>
    </dialog>
  );
}
