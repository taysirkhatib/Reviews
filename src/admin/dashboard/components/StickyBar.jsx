// STICKY BAR: a slim copy of the header (company name, tabs, toolbar) that slides down from the top once the
// real header has scrolled away. Hidden copies are invisible to the keyboard and screen readers.
export const BAR_HEIGHT = 61; // keep in step with .dash-bar in ../Dashboard.css (also the sticky table header offset)

export default function StickyBar({ show, children }) {
  return (
    <div className={show ? "dash-bar show" : "dash-bar"} aria-hidden={!show}>
      <div className="dash-bar-in">{children}</div>
    </div>
  );
}
