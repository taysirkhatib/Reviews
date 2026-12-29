export default function Card({ wide = false, className = "", theme, style, children }) {
  const classes = ["card", wide && "dash", className].filter(Boolean).join(" ");
  return (
    <main className={classes} data-theme={theme} style={style}>
      {children}
    </main>
  );
}
