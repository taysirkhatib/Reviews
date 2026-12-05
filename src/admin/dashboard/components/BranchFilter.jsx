import { useEffect, useState } from "react";
import Icon from "../../../ui/Icon";
import { onOptionKeys, PickerButton, PopOption, PopoverPanel, useFocusChosen, usePopover } from "../../shell/Popover";

const SEARCH_FROM = 7; // a search box once there are this many branches

// Branch picker for owners and admins of a company with several branches: "All branches" or one.
export default function BranchFilter({ branches, value, onChange }) {
  const pop = usePopover();
  useFocusChosen(pop);
  const [query, setQuery] = useState("");
  const current = branches.find((b) => b.id === value);
  const open = branches.filter((b) => b.active).length;

  useEffect(() => {
    if (pop.open) setQuery(""); // each time it opens, start from a clear search
  }, [pop.open]);

  const pick = (id) => {
    onChange(id);
    pop.close();
  };
  const q = query.trim().toLowerCase();
  const shown = q ? branches.filter((b) => b.name.toLowerCase().includes(q) || b.code.includes(q)) : branches;

  return (
    <>
      <PickerButton
        pop={pop}
        icon="pin"
        label="Branch"
        value={current ? current.name : "All branches"}
        active={Boolean(current)}
      />
      {pop.open && (
        <PopoverPanel pop={pop} title="Branch" className="branch-pop">
          {branches.length >= SEARCH_FROM && (
            <label className="pop-search">
              <Icon name="search" size={15} />
              <input
                type="search"
                placeholder="Find a branch"
                aria-label="Find a branch"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => event.key === "ArrowDown" && pop.panel.current?.querySelector('[role="option"]')?.focus()}
              />
            </label>
          )}
          <div className="pop-list" role="listbox" aria-label="Branch" onKeyDown={onOptionKeys}>
            {!q && (
              <>
                <PopOption
                  selected={!current}
                  onPick={() => pick("all")}
                  icon="layers"
                  title="All branches"
                  hint={`Combined · ${open} taking ratings`}
                />
                <div className="pop-sep" role="presentation" />
              </>
            )}
            {shown.map((branch) => (
              <PopOption
                key={branch.id}
                selected={branch.id === value}
                onPick={() => pick(branch.id)}
                dot={branch.active ? "open" : "closed"}
                title={branch.name}
                tag={branch.is_default ? "Main" : branch.active ? null : "Closed"}
                tagTone={branch.active ? undefined : "muted"}
                hint={branch.active ? "Taking ratings" : "Not taking ratings · history kept"}
              />
            ))}
            {!shown.length && <p className="pop-empty">No branch matches “{query}”.</p>}
          </div>
        </PopoverPanel>
      )}
    </>
  );
}
