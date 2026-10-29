// OVERVIEW | REVIEWS | FOLLOW-UP | CALENDAR
export default function Tabs({ view, onChange, pending }) {
  const tabs = [
    ["overview", "OVERVIEW"],
    ["reviews", "REVIEWS"],
    ["followup", `FOLLOW-UP (${pending})`],
    ["calendar", "CALENDAR"],
  ];

  return (
    <div className="tools" style={{ marginTop: 18 }}>
      {tabs.map(([key, label]) => (
        <button
          key={key}
          className={view === key ? "tbtn active" : "tbtn"}
          onClick={() => onChange(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
