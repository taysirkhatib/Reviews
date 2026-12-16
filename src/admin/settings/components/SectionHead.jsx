import { createContext, useContext } from "react";
import { createPortal } from "react-dom";

// Where a section's main button goes: the page header's right side (SettingsPage gives the spot).
export const HeadSlot = createContext(null);

// A section's main button (NEW BRANCH, NEW ACCOUNT, ORIGINAL WORDING…), shown in the page header beside the
// light / dark button. The section's title and line about it come from SettingsPage's SECTIONS.
export default function SectionHead({ action }) {
  const slot = useContext(HeadSlot);
  return slot && action ? createPortal(action, slot) : null;
}
