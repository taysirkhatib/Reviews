// Read-only stars, e.g. ★★★☆☆ (filled stars are bright, the rest are dim).
export default function StarRow({ value }) {
  if (!value) return <>–</>;
  return (
    <span className="st">
      {"★".repeat(value)}
      <i>{"★".repeat(5 - value)}</i>
    </span>
  );
}
