export default function Card({ wide = false, className = "", theme, children }) {
  const classes = ["card", wide && "dash", className].filter(Boolean).join(" ");
  return (
    <main className={classes} data-theme={theme}>
      {children}
    </main>
  );
}
