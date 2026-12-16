import Icon from "../../../ui/Icon";

// Tabs inside a Settings section (Reviews page, Feedback page), so a long section shows one part at a time.
// tabs: [[key, label, icon, count]]; value: the key shown; ← / → move between them.
export default function SubTabs({ tabs, value, onChange, label, id }) {
  const at = tabs.findIndex(([key]) => key === value);
  function onKeyDown(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (at + step + tabs.length) % tabs.length;
    onChange(tabs[next][0]);
    event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
  }
  return (
    <nav className="set-subtabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
      {tabs.map(([key, text, icon, count]) => (
        <button
          key={key}
          type="button"
          role="tab"
          id={`${id}-tab-${key}`}
          aria-selected={key === value}
          aria-controls={`${id}-panel`}
          tabIndex={key === value ? 0 : -1}
          className={key === value ? "set-subtab active" : "set-subtab"}
          onClick={() => onChange(key)}
        >
          {icon && <Icon name={icon} size={15} />}
          {text}
          {count != null && <span className="set-subtab-count">{count}</span>}
        </button>
      ))}
    </nav>
  );
}

// The part of a section a SubTabs shows.
export function SubPanel({ id, value, children }) {
  return (
    <div className="set-subpanel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${value}`} key={value}>
      {children}
    </div>
  );
}
