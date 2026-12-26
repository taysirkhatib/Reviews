// A PILL WITH TWO CHOICES: the brown piece slides to the one that is on. picked: 0 or 1.
import "./Switch.css";

export default function Switch({ label, options, picked, onPick }) {
  return (
    <div className="switch" role="group" aria-label={label}>
      <i style={{ translate: picked ? "100% 0" : "0 0" }} />
      {options.map((option, i) => (
        <button key={i} type="button" aria-pressed={i === picked} onClick={() => onPick(i)}>
          {option}
        </button>
      ))}
    </div>
  );
}
