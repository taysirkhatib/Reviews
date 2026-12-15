import { useCallback, useEffect, useState } from "react";
import { PAGES, readFeedbackPage, readReviewsPage } from "../../../core/pages";
import { fetchPageSettings, savePageSettings } from "../../../core/siteSettings";
import { isMissingSetup } from "../../../core/branches";

const PAGE_KEYS = {
  reviews: { key: "reviews_page", read: readReviewsPage },
  feedback: { key: "feedback_page", read: readFeedbackPage },
};

// Settings > Reviews page / Feedback page: the saved settings of one page ("reviews" or "feedback") and the
// admin's unsaved changes (kept in SettingsPage, so switching tabs doesn't lose them).
// The draft holds what the admin types (it may be blank for a moment); saving tidies it (src/core/pages.js).
// → { loading, error, missing, saved, draft, dirty, setDraft, discard, save }
export default function usePageDraft(page) {
  const { key, read } = PAGE_KEYS[page];
  const [state, setState] = useState(() => {
    const none = read(null);
    return { loading: true, error: "", missing: false, saved: none, draft: none };
  });

  useEffect(() => {
    let alive = true;
    fetchPageSettings(key, 10000).then(({ data, error }) => {
      if (!alive) return;
      const missing = Boolean(error) && isMissingSetup(error);
      if (error && !missing) return setState((s) => ({ ...s, loading: false, error: error.message }));
      const value = read(missing ? null : data);
      if (!missing) PAGES[page] = value; // in case another admin changed it since this page opened
      setState({ loading: false, error: "", missing, saved: value, draft: value });
    });
    return () => {
      alive = false;
    };
  }, [key, read, page]);

  const dirty = !state.loading && JSON.stringify(state.draft) !== JSON.stringify(state.saved);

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

  // change part of it: setDraft({ heading }), or setDraft((draft) => ({ ...draft, loves: [...] }))
  const setDraft = useCallback(
    (patch) => setState((s) => ({ ...s, draft: { ...s.draft, ...(typeof patch === "function" ? patch(s.draft) : patch) } })),
    []
  );
  const discard = useCallback(() => setState((s) => ({ ...s, draft: s.saved })), []);

  const save = useCallback(
    async (draft) => {
      const value = read(draft);
      const { error } = await savePageSettings(key, value);
      if (error) return { error };
      PAGES[page] = value;
      setState((s) => ({ ...s, saved: value, draft: value }));
      return { error: null };
    },
    [key, read, page]
  );

  return { ...state, dirty, setDraft, discard, save };
}
