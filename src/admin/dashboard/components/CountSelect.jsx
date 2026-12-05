import SelectMenu from "../../shell/SelectMenu";

const OPTIONS = [10, 20, 30, "all"];

// How many rows to show: Last 10 / 20 / 30 / All. total: how many match (shown next to "All").
export default function CountSelect({ value, onChange, total }) {
  const options = OPTIONS.map((option) =>
    option === "all"
      ? { value: "all", label: "All", hint: total == null ? "Every matching review" : `All ${total} matching reviews` }
      : { value: option, label: `Last ${option}`, hint: `The ${option} newest reviews` }
  );
  return <SelectMenu label="Show" icon="layers" value={value} options={options} onChange={onChange} active={value !== 10} />;
}

export const limitRows = (rows, limit) => (limit === "all" ? rows : rows.slice(0, limit));
