import { useCallback, useEffect, useState } from "react";
import { applyEffectSettings, readEffect } from "../../../core/effect";
import { fetchEffectSettings, saveEffectSettings } from "../../../core/siteSettings";
import { isMissingSetup } from "../../../core/branches";

const KEYS = ["theme", "strength", "lines", "lineStrength"];
const same = (a, b) => KEYS.every((key) => a[key] === b[key]) && String(a.icons) === String(b.icons);

// Settings > Effects: the saved falling effect and background lines, and the admin's unsaved choice (kept here, in SettingsPage, so
// switching tabs doesn't lose it).
// → { loading, error, missing, saved, draft, dirty, setDraft, discard, save }
export default function useEffectDraft() {
  const [state, setState] = useState(() => {
    const none = readEffect(null);
    return { loading: true, error: "", missing: false, saved: none, draft: none };
  });

  useEffect(() => {
    let alive = true;
    fetchEffectSettings(10000).then(({ data, error }) => {
      if (!alive) return;
      const missing = Boolean(error) && isMissingSetup(error);
      if (error && !missing) return setState((s) => ({ ...s, loading: false, error: error.message }));
      const value = readEffect(missing ? null : data);
      if (!missing) applyEffectSettings(value); // in case another admin changed it since this page opened
      setState({ loading: false, error: "", missing, saved: value, draft: value });
    });
    return () => {
      alive = false;
    };
  }, []);

  const dirty = !state.loading && !same(state.draft, state.saved);

  // the browser asks before closing / reloading the tab with unsaved changes
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // change part of the choice: setDraft({ theme }), setDraft({ lines }), …
  const setDraft = useCallback((patch) => setState((s) => ({ ...s, draft: { ...s.draft, ...patch } })), []);
  const discard = useCallback(() => setState((s) => ({ ...s, draft: s.saved })), []);

  const save = useCallback(async (draft) => {
    const value = readEffect(draft);
    const { error } = await saveEffectSettings(value);
    if (error) return { error };
    applyEffectSettings(value);
    setState((s) => ({ ...s, saved: value, draft: value }));
    return { error: null };
  }, []);

  return { ...state, dirty, setDraft, discard, save };
}
