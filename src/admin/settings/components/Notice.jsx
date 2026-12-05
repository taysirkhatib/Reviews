import Icon from "../../../ui/Icon";

// A highlighted box: a one-time set-up step, a warning or a tip. tone: "setup" | "warn" | "info".
export default function Notice({ tone = "info", icon, title, children, action }) {
  const icons = { setup: "settings", warn: "alert", info: "sparkle" };
  return (
    <div className={`set-notice ${tone}`} role={tone === "warn" ? "alert" : undefined}>
      <span className="set-notice-icon" aria-hidden="true">
        <Icon name={icon || icons[tone]} size={16} />
      </span>
      <div className="set-notice-body">
        {title && <b>{title}</b>}
        <div>{children}</div>
        {action}
      </div>
    </div>
  );
}
