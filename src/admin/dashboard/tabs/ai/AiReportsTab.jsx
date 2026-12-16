import Icon from "../../../../ui/Icon";
import "./AiReports.css";

// AI REPORTS (owners and admins): an empty screen for now. Later: written summaries of the reviews and the
// feedback (what guests praise, what keeps going wrong, per branch). Nothing is loaded or sent anywhere yet.
export default function AiReportsTab() {
  return (
    <section className="ai-empty" aria-label="AI reports">
      <span className="ai-mark" aria-hidden="true">
        <Icon name="sparkle" size={26} />
      </span>
      <h2>AI reports are coming</h2>
      <p>Short written reports on your reviews and feedback will show here.</p>
      <span className="ai-soon">COMING SOON</span>
    </section>
  );
}
