// A small row of buttons, like Weekly | Monthly. `picked` is the one that is on.
export default function Choices({ label, options, picked, onPick }) {
  return (
    <div className="choices" role="group" aria-label={label}>
      {options.map((option, i) => (
        <button key={option} type="button" aria-pressed={i === picked} onClick={() => onPick(i)}>
          {option}
        </button>
      ))}
    </div>
  );
}
