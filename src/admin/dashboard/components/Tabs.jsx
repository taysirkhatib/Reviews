import Icon from "../../../ui/Icon";

const TABS = [
  ["overview", "OVERVIEW", "grid"],
  ["reviews", "REVIEWS", "list"],
  ["followup", "FOLLOW-UP", "phone"],
  ["calendar", "CALENDAR", "calendar"],
];

// OVERVIEW | REVIEWS | FOLLOW-UP | CALENDAR: one track with a pill that slides to the chosen tab, an icon on
// each, and the customers still to call as a badge on FOLLOW-UP. ← / → move between tabs.
export default function Tabs({ view, onChange, pending }) {
  const index = Math.max(0, TABS.findIndex(([key]) => key === view));

  function onKeyDown(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + TABS.length) % TABS.length;
    onChange(TABS[next][0]);
    event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
  }

  return (
    <div className="dash-tabs-wrap">
      <div className="dash-tabs" role="tablist" aria-label="Dashboard" onKeyDown={onKeyDown} style={{ "--i": index }}>
        <span className="tab-pill" aria-hidden="true" />
        {TABS.map(([key, label, icon]) => (
          <button
            key={key}
            type="button"
            role="tab"
            className="tab"
            aria-selected={view === key}
            tabIndex={view === key ? 0 : -1}
            onClick={() => onChange(key)}
          >
            <Icon name={icon} size={15} />
            {label}
            {key === "followup" && pending > 0 && (
              <span className="tab-badge" aria-label={`${pending} to call`}>
                {pending}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
