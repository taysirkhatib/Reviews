import { useCallback, useEffect, useState } from "react";
import { listBranches } from "../../core/branches";
import { isMissingSetup } from "../../errors";

// The branches this account may see (owners and admins: all; a branch account: its own), loaded once.
//   missing: the database has no branches yet (schema.sql / roles.sql not run again since branches came)
export default function useBranches() {
  const [state, setState] = useState({ branches: [], loading: true, error: "", missing: false });

  const reload = useCallback(async () => {
    const { data, error } = await listBranches();
    const missing = Boolean(error) && isMissingSetup(error);
    setState({ branches: data || [], loading: false, error: error && !missing ? error.message : "", missing });
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // Put a changed or new branch in the list straight away (Settings), keeping the default first.
  const upsert = useCallback(
    (branch) =>
      setState((s) => {
        const exists = s.branches.some((b) => b.id === branch.id);
        return {
          ...s,
          branches: exists ? s.branches.map((b) => (b.id === branch.id ? branch : b)) : [...s.branches, branch],
        };
      }),
    []
  );

  // Take a deleted branch out of the list (Settings).
  const remove = useCallback((id) => setState((s) => ({ ...s, branches: s.branches.filter((b) => b.id !== id) })), []);

  return { ...state, reload, upsert, remove };
}
