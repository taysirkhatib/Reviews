import { onOptionKeys, PickerButton, PopOption, PopoverPanel, useFocusChosen, usePopover } from "./Popover";

// A dropdown in the owner area's style (replaces <select>): a button showing the choice, and a panel of
// options with a small line each and a ✓ on the chosen one. Keyboard: arrows, Home / End, Enter, Esc.
//   options: [{ value, label, hint?, icon?, dot?, tag?, tagTone? }]
//   variant: "pill" (toolbars, filters) or "field" (a full-width box in a form; the panel is as wide)
//   active: tint the button (it shows something other than the default)
export default function SelectMenu({
  label,
  icon,
  value,
  options,
  onChange,
  placeholder = "Choose…",
  variant = "pill",
  active = false,
  id,
}) {
  const field = variant === "field";
  const pop = usePopover({ align: field ? "left" : "auto", matchWidth: field });
  useFocusChosen(pop);
  const current = options.find((o) => o.value === value);

  const pick = (next) => {
    if (next !== value) onChange(next);
    pop.close();
  };

  return (
    <>
      <PickerButton
        pop={pop}
        id={id}
        icon={icon}
        label={label}
        value={current ? current.label : placeholder}
        variant={variant}
        active={active}
        empty={!current}
      />
      {pop.open && (
        <PopoverPanel pop={pop} title={label} className={field ? "select-pop field" : "select-pop"}>
          <div className="pop-list" role="listbox" aria-label={label} onKeyDown={onOptionKeys}>
            {options.map((option) => (
              <PopOption
                key={String(option.value)}
                selected={option.value === value}
                onPick={() => pick(option.value)}
                icon={option.icon}
                dot={option.dot}
                title={option.label}
                tag={option.tag}
                tagTone={option.tagTone}
                hint={option.hint}
              />
            ))}
          </div>
        </PopoverPanel>
      )}
    </>
  );
}
