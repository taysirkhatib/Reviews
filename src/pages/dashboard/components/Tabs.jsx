// OVERVIEW | REVIEWS | QUESTIONS | FOLLOW-UP | COMMENTS | CALENDAR
export default function Tabs({ view, onChange, pending, commentCount }) {
  const tabs = [
    ["overview", "OVERVIEW"],
    ["reviews", "REVIEWS"],
    ["questions", "QUESTIONS"],
    ["followup", `FOLLOW-UP (${pending})`],
    ["comments", `COMMENTS (${commentCount})`],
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
