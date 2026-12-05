import { useCallback, useEffect, useState } from "react";
import { applyQuestionSettings, mergeQuestions, sameAsFile, toSaved } from "../../../core/questions";
import { fetchQuestionSettings, saveQuestionSettings } from "../../../core/siteSettings";
import { isMissingSetup } from "../../../core/branches";

const clone = (list) => list.map((q) => ({ ...q }));
const same = (a, b) => JSON.stringify(toSaved(a)) === JSON.stringify(toSaved(b));

// Settings > Questions: the saved wording and the admin's unsaved edits (kept here, in SettingsPage, so
// switching tabs doesn't lose them).
// → { loading, error, missing, saved, draft, dirty, setDraft, discard, save }
export default function useQuestionDraft() {
  const [state, setState] = useState({ loading: true, error: "", missing: false, saved: [], draft: [] });

  useEffect(() => {
    let alive = true;
    fetchQuestionSettings(10000).then(({ data, error }) => {
      if (!alive) return;
      const missing = Boolean(error) && isMissingSetup(error);
      if (error && !missing) return setState((s) => ({ ...s, loading: false, error: error.message }));
      if (!missing) applyQuestionSettings(data); // in case another admin changed them since this page opened
      const list = mergeQuestions(missing ? null : data);
      setState({ loading: false, error: "", missing, saved: list, draft: clone(list) });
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

  const setDraft = useCallback(
    (update) => setState((s) => ({ ...s, draft: typeof update === "function" ? update(s.draft) : update })),
    []
  );
  const discard = useCallback(() => setState((s) => ({ ...s, draft: clone(s.saved) })), []);

  // Saves the draft; the file's own wording is saved as [] (so later changes to the file show again).
  const save = useCallback(async (draft) => {
    const value = sameAsFile(draft) ? [] : toSaved(draft);
    const { error } = await saveQuestionSettings(value);
    if (error) return { error };
    applyQuestionSettings(value);
    const list = mergeQuestions(value);
    setState((s) => ({ ...s, saved: list, draft: clone(list) }));
    return { error: null };
  }, []);

  return { ...state, dirty, setDraft, discard, save };
}
