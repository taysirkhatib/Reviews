// An on / off row: a switch, a title and a line under it that can change with the switch.
export default function Switch({ checked, onChange, title, text }) {
  return (
    <label className="set-switch">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="switch" aria-hidden="true" />
      <span>
        <b>{title}</b>
        {text && <small>{text}</small>}
      </span>
    </label>
  );
}
