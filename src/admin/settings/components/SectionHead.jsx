import Icon from "../../../ui/Icon";

// A section's title row: icon, title, one line about it, and its main button.
export default function SectionHead({ icon, title, text, action }) {
  return (
    <header className="set-section-head">
      <span className="set-icon" aria-hidden="true">
        <Icon name={icon} size={18} />
      </span>
      <div>
        <h3>{title}</h3>
        <p className="set-desc">{text}</p>
      </div>
      {action}
    </header>
  );
}
