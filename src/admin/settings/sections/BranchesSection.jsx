import BranchCard from "../components/BranchCard";
import { DatabaseSetup } from "../components/SetupNotices";
import { SETTINGS } from "../../../errors";

// BRANCHES: every branch as a card with its rating links and QR codes. Only to look at: branches and their logins are
// added, renamed, closed and deleted in super admin.
export default function BranchesSection({ branchState }) {
  const { branches, loading, error, missing } = branchState;
  if (missing) return <DatabaseSetup />;
  if (loading) return <div className="panel set-card sk-card" aria-label="Loading" />;
  if (error) return <p className="set-result error">{SETTINGS.loadFailed("the branches", error)}</p>;

  return (
    <>
      <div className="set-stats">
        <span>
          <b>{branches.length}</b> {branches.length === 1 ? "branch" : "branches"}
        </span>
        <span>
          <b>{branches.filter((b) => b.active).length}</b> taking ratings
        </span>
      </div>
      <div className="branch-list">
        {branches.map((branch) => (
          <BranchCard key={branch.id} branch={branch} />
        ))}
      </div>
    </>
  );
}
