import BranchFilter from "./BranchFilter";
import ThemeToggle from "./ThemeToggle";
import TimeFilter from "./TimeFilter";

// Top-right controls: light / dark, branch picker (several branches only) and time filter (both apply to every
// tab). Who is signed in, Settings and Sign out are in the sidebar (Sidebar.jsx).
// branchStats: Map(branch id → { count, avg }) in the chosen time, for the branch picker; may be empty.
// showTime: false hides the time filter (Customers keeps everyone, whatever the time; Tables is live). allBranches: false
// leaves "All branches" out of the picker (Tables).
export default function Toolbar({ theme, onToggleTheme, time, onTimeChange, branches, branch, branchStats, onBranchChange, showTime = true, allBranches = true }) {
  return (
    <div className="tools">
      <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      {branches && <BranchFilter branches={branches} value={branch} stats={branchStats} onChange={onBranchChange} all={allBranches} />}
      {showTime && <TimeFilter value={time} onChange={onTimeChange} />}
    </div>
  );
}
