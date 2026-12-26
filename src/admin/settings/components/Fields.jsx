import { useId } from "react";
import Icon from "../../../ui/Icon";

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
