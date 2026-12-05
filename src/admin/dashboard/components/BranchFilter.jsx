import Icon from "../../../ui/Icon";

// Branch picker for owners and admins of a company with several branches: "All branches" or one.
export default function BranchFilter({ branches, value, onChange }) {
  return (
    <label className="branch-pick">
      <Icon name="pin" size={14} />
      <select aria-label="Branch" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="all">All branches</option>
        {branches.map((branch) => (
          <option key={branch.id} value={branch.id}>
            {branch.name}
            {branch.active ? "" : " (closed)"}
          </option>
        ))}
      </select>
    </label>
  );
}
