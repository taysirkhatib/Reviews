import { useCallback, useEffect, useState } from "react";
import {
  ADDED_KEYS,
  applyQuestionSettings,
  mergeQuestions,
  sameAsFile,
  toSaved,
} from "../../../core/questions";
import {
  applyFieldSettings,
  mergeFields,
  sameFields,
  toSavedFields,
} from "../../../core/fields";
import {
  fetchSiteSettings,
  saveFieldSettings,
  saveQuestionSettings,
} from "../../../core/siteSettings";
import { clearQuestionRatings } from "../../../core/reviews";
import { isMissingSetup } from "../../../errors";

const clone = (list) => list.map((q) => ({ ...q }));
const same = (a, b) =>
  JSON.stringify(toSaved(a)) === JSON.stringify(toSaved(b));

// Settings > Questions: the saved wording and the admin's unsaved edits (kept here, in SettingsPage, so
// switching tabs doesn't lose them), plus the boxes under the questions (core/fields.js).
// → { loading, error, missing, saved, draft, savedFields, fields, dirty, setDraft, setFields, discard, save }
export default function useQuestionDraft() {
  const [state, setState] = useState({
    loading: true,
    error: "",
    missing: false,
    saved: [],
    draft: [],
    savedFields: mergeFields(null),
    fields: mergeFields(null),
  });

  useEffect(() => {
    let alive = true;
    fetchSiteSettings(10000, ["questions", "fields"]).then(
      ({ data: settings, error }) => {
        if (!alive) return;
        const missing = Boolean(error) && isMissingSetup(error);
        if (error && !missing)
          return setState((s) => ({
            ...s,
            loading: false,
            error: error.message,
          }));
        const data = missing ? null : settings.questions;
        const fieldsSaved = missing ? null : settings.fields;
        const fields = mergeFields(fieldsSaved);
        if (!missing) {
          // in case another admin changed them since this page opened
          applyQuestionSettings(data);
          applyFieldSettings(fieldsSaved);
        }
        const list = mergeQuestions(data);
        setState({
          loading: false,
          error: "",
          missing,
          saved: list,
          draft: clone(list),
          savedFields: fields,
          fields: clone(fields),
        });
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  const questionsDirty =
    !state.loading &&
    (!same(state.draft, state.saved) || state.draft.some((q) => q.fresh));
  const fieldsDirty =
    !state.loading && !sameFields(state.fields, state.savedFields);
  const dirty = questionsDirty || fieldsDirty;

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
    (update) =>
      setState((s) => ({
        ...s,
        draft: typeof update === "function" ? update(s.draft) : update,
      })),
    [],
  );
  const setFields = useCallback(
    (update) =>
      setState((s) => ({
        ...s,
        fields: typeof update === "function" ? update(s.fields) : update,
      })),
    [],
  );
  const discard = useCallback(
    () =>
      setState((s) => ({
        ...s,
        draft: clone(s.saved),
        fields: clone(s.savedFields),
      })),
    [],
  );

  // Saves what changed: the questions (the file's own wording is saved as [], so later changes to the file
  // show again) and / or the boxes (as they started: saved as []). An added question that was deleted, or a new
  // one in its column, has the column's ratings erased first, so old stars never count for a new question.
  const save = useCallback(
    async (draft, fields) => {
      if (questionsDirty) {
        const kept = (key) => draft.some((q) => q.key === key && !q.fresh);
        const used = (key) => draft.some((q) => q.key === key) || state.saved.some((q) => q.key === key);
        for (const key of ADDED_KEYS.filter((k) => used(k) && !kept(k))) {
          const { error } = await clearQuestionRatings(key);
          if (error) return { error };
        }
        const value = sameAsFile(draft) ? [] : toSaved(draft);
        const { error } = await saveQuestionSettings(value);
        if (error) return { error };
        applyQuestionSettings(value);
        const list = mergeQuestions(value);
        setState((s) => ({ ...s, saved: list, draft: clone(list) }));
      }
      if (fieldsDirty) {
        const value = sameFields(fields, mergeFields(null))
          ? []
          : toSavedFields(fields);
        const { error } = await saveFieldSettings(value);
        if (error) return { error };
        applyFieldSettings(value);
        const list = mergeFields(value);
        setState((s) => ({ ...s, savedFields: list, fields: clone(list) }));
      }
      return { error: null };
    },
    [questionsDirty, fieldsDirty, state.saved],
  );

  return { ...state, dirty, setDraft, setFields, discard, save };
}
