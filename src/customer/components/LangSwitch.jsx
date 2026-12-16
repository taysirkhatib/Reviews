import { LANGUAGES } from "../../config/language";
import "./LangSwitch.css";

// EN | AR: a small pill in the top-right corner of the rating and feedback pages (config/language.js).
// It stays top-right in both languages; the one in use is filled.
export default function LangSwitch({ lang, onChange, className = "" }) {
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label="Language / اللغة" dir="ltr">
      {LANGUAGES.map((l) => (
        <button
          type="button"
          key={l.code}
          lang={l.code}
          aria-pressed={lang === l.code}
          aria-label={l.name}
          className={lang === l.code ? "on" : ""}
          onClick={() => onChange(l.code)}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
