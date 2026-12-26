import { useEffect, useState } from "react";
import { listBranches } from "../../core/branches";
import { isMissingSetup } from "../../errors";

// The branches this account may see (an owner: all; a branch's manager: their own), loaded once.
//   missing: the database has no branches yet (one of the files in supabase/ still has to be run)
export default function useBranches() {
  const [state, setState] = useState({ branches: [], loading: true, error: "", missing: false });

  useEffect(() => {
    listBranches().then(({ data, error }) => {
      const missing = Boolean(error) && isMissingSetup(error);
      setState({ branches: data || [], loading: false, error: error && !missing ? error.message : "", missing });
    });
  }, []);

  return state;
}
