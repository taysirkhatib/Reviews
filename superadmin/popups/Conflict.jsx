import { when } from "../lib/days";
import { Button } from "../ui/Parts";
import { openPopup, Popup, useClose } from "../ui/Popup";

// SOMEBODY ELSE SAVED THIS PAGE while it was being changed here. conflict: { who, role, what, more, at }
export const openConflict = (conflict, mine, theirs) => openPopup(<Conflict {...conflict} mine={mine} theirs={theirs} />);
function Conflict({ who, what, more, at, mine, theirs }) {
  const close = useClose();
  const pick = (work) => () => {
    close();
    work();
  };
  return (
    <Popup
      title={`${who} changed this page too`}
      yes="Save mine"
      onSubmit={pick(mine)}
      buttons={
        <Button kind="line" onClick={pick(theirs)}>
          Keep {who}'s
        </Button>
      }
    >
      <p>While you were editing, {who} saved this page:</p>
      <p className="note">
        {more || what}
        <br />
        <small>{when(at)}</small>
      </p>
      <p>Saving yours replaces it.</p>
    </Popup>
  );
}
