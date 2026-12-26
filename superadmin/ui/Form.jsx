import Icon from "./Icon";

// WHAT PEOPLE TYPE IN AND SWITCH. (The dropdown is Select.jsx.) onChange gets the new value, not the event.

export const Field = ({ label, note, className = "", children }) => (
  <label className={`field ${className}`.trim()}>
    <span>{label}</span>
    {children}
    {note}
  </label>
);
// the same around something that isn't one box: a row of choices, a box with a button
export const Group = ({ label, note, className = "", children }) => (
  <div className={`field ${className}`.trim()}>
    <span>{label}</span>
    {children}
    {note}
  </div>
);
export const Input = ({ onChange, ...rest }) => <input {...rest} onChange={(event) => onChange(event.target.value)} />;
export const TextArea = ({ onChange, ...rest }) => <textarea {...rest} onChange={(event) => onChange(event.target.value)} />;

// what is typed while the page looks something up for it
export const Search = ({ value, onChange, label }) => (
  <label className="search">
    <Icon name="search" size={16} />
    <input type="search" value={value} placeholder={label} aria-label={label} autoComplete="off" spellCheck="false" onChange={(event) => onChange(event.target.value)} />
  </label>
);

export const Toggle = ({ on, onChange, title, text, disabled }) => (
  <label className="switch">
    <input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
    <i />
    <span>
      <b>{title}</b>
      {text && <small>{text}</small>}
    </span>
  </label>
);
export const BareSwitch = ({ on, onChange, label, disabled }) => (
  <label className="switch bare">
    <input type="checkbox" role="switch" checked={on} disabled={disabled} aria-label={label} onChange={(event) => onChange(event.target.checked)} />
    <i />
  </label>
);

// a few choices next to each other: [[value, text], …]
export const Seg = ({ value, options, onChange, label, className = "" }) => (
  <div className={`seg ${className}`.trim()} role="group" aria-label={label}>
    {options.map(([v, text]) => (
      <button key={v} type="button" aria-pressed={String(v) === String(value)} onClick={() => onChange(v)}>
        {text}
      </button>
    ))}
  </div>
);
