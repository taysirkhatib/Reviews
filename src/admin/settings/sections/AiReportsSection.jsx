import { useEffect, useState } from "react";
import { fetchAiReportsSettings, saveAiReportsSettings } from "../../../core/siteSettings";
import { SETTINGS } from "../../../errors";
import Switch from "../components/Switch";

// SETTINGS > AI REPORTS: switches the AI reports on or off (site_settings "ai_reports", supabase/ai-reports.sql).
// Off: neither the schedule nor MAKE REPORTS writes a report (nothing is sent to OpenAI); the reports already
// written stay in the dashboard's AI REPORTS tab. Saved the moment it is switched.
export default function AiReportsSection({ notify }) {
  const [state, setState] = useState({ loading: true, error: "", enabled: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchAiReportsSettings(10000).then(({ data, error }) => {
      if (alive) setState({ loading: false, error: error ? error.message : "", enabled: data?.enabled !== false });
    });
    return () => {
      alive = false;
    };
  }, []);

  async function change(enabled) {
    if (saving) return;
    setSaving(true);
    const { error } = await saveAiReportsSettings(enabled);
    setSaving(false);
    if (error) return notify(error.message, "error");
    setState((s) => ({ ...s, enabled }));
    notify(enabled ? "AI reports are on." : "AI reports are off: no new reports are written.");
  }

  if (state.loading) return <div className="panel set-card sk-card" aria-label="Loading" />;
  if (state.error) return <p className="set-result error">{SETTINGS.loadFailed("this setting", state.error)}</p>;

  return (
    <section className="panel set-card page-card" aria-label="AI reports">
      <Switch
        checked={state.enabled}
        onChange={change}
        title="Make AI reports"
        text={
          state.enabled
            ? "On: a weekly report every Monday and a monthly one on the 1st, at 9:00 (the shop's time). You can also press MAKE REPORTS."
            : "Off: no new reports are written and nothing is sent to OpenAI. The reports already written stay readable."
        }
      />
    </section>
  );
}
