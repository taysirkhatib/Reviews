import { useId, useState } from "react";
import Icon from "../../../ui/Icon";
import { generatePassword } from "../lib/helpers";

// A labelled text box. `hint` shows under it (or `error`, in red, once there is one).
// `children` go inside the box, after the input (small buttons).
export function TextField({ label, hint, error, icon, prefix, children, ...input }) {
  const id = useId();
  return (
    <div className="set-input">
      <label className="set-label" htmlFor={id}>
        {label}
      </label>
      <div className={error ? "set-control invalid" : "set-control"}>
        {icon && <Icon name={icon} size={16} />}
        {prefix && <span className="set-prefix">{prefix}</span>}
        <input id={id} aria-invalid={Boolean(error)} {...input} />
        {children}
      </div>
      {(error || hint) && <p className={error ? "set-hint error" : "set-hint"}>{error || hint}</p>}
    </div>
  );
}

// A password box with show / hide and NEW (a fresh strong password). Shown in plain text by default, so
// the admin can read it out or copy it for the person.
export function PasswordField({ value, onChange, label = "Password", error, hint }) {
  const [reveal, setReveal] = useState(true);
  return (
    <TextField
      label={label}
      icon="lock"
      type={reveal ? "text" : "password"}
      autoComplete="new-password"
      spellCheck={false}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      error={error}
      hint={hint}
    >
      <button
        type="button"
        className="set-inline-btn"
        aria-label={reveal ? "Hide password" : "Show password"}
        title={reveal ? "Hide" : "Show"}
        onClick={() => setReveal((r) => !r)}
      >
        <Icon name={reveal ? "eyeOff" : "eye"} size={16} />
      </button>
      <button
        type="button"
        className="set-inline-btn text"
        title="Make a new strong password"
        onClick={() => {
          onChange(generatePassword());
          setReveal(true);
        }}
      >
        <Icon name="refresh" size={14} />
        NEW
      </button>
    </TextField>
  );
}
