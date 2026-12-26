import { Button } from "../ui/Parts";
import { Popup, useClose } from "../ui/Popup";
import { copy } from "../ui/Qr";

// THE TEN BACKUP CODES, shown once: the database keeps only what checks them
export default function BackupCodes({ list }) {
  const close = useClose();
  return (
    <Popup
      title="Your new backup codes"
      no=""
      buttons={
        <>
          <Button kind="line" icon="copy" onClick={() => copy(list.join("\n"))}>
            Copy them
          </Button>
          <Button onClick={close}>I saved them</Button>
        </>
      }
    >
      <ol className="codes">
        {list.map((code) => (
          <li key={code}>
            <code>{code}</code>
          </li>
        ))}
      </ol>
      <p>Each one signs you in once, in place of the 6 digits. They are shown only now, and older ones stopped working.</p>
    </Popup>
  );
}
