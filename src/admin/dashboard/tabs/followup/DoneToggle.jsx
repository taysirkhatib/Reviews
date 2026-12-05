// "Contacted" tick for a follow-up customer: a pill with a box that draws its check mark when ticked.
// big: the larger one in the details popup. Still a real checkbox underneath (keyboard, screen readers).
export default function DoneToggle({ checked, onChange, big = false, label = "Mark done", doneLabel = "Contacted" }) {
  return (
    <label className={["done-toggle", checked && "on", big && "big"].filter(Boolean).join(" ")}>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="done-box" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M5.5 12.5l4.2 4.2L18.5 7.8" />
        </svg>
      </span>
      <span className="done-text">{checked ? doneLabel : label}</span>
    </label>
  );
}
