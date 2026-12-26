import { Button, IconButton } from "./Parts";
import { useWork } from "./Popup";
import { toast } from "./Toast";

// A BUTTON THAT DOES SOMETHING AT ONCE, without a pop-up: it can't be pressed twice meanwhile, and what went wrong shows in the
// short note at the bottom. work() answers that, or nothing; `done` is the note when it worked
export default function WorkButton({ work, done, disabled, as: Shown = Button, ...rest }) {
  const { busy, run } = useWork();
  const go = () =>
    run(async () => {
      const wrong = await work();
      if (wrong || done) toast(wrong || done);
    });
  return <Shown {...rest} disabled={disabled || busy} aria-busy={busy || undefined} onClick={go} />;
}
export const WorkIcon = (props) => <WorkButton as={IconButton} {...props} />;
