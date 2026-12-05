import { createContext, useContext } from "react";

// BRANCH COLUMN: while the dashboard shows every branch of a company with several, the tables add a
// Branch column. The value is a function (branch id → name), or null for no column (one branch, or a single
// branch picked / a branch account).
export const BranchLabel = createContext(null);
export const useBranchLabel = () => useContext(BranchLabel);
