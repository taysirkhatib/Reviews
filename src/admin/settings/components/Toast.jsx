import { useCallback, useEffect, useState } from "react";
import Icon from "../../../ui/Icon";

// A short confirmation at the bottom of the screen ("Downtown is closed"). useToast() → [toast, notify].
export function useToast() {
  const [toast, setToast] = useState(null);
  const notify = useCallback((text, tone = "success") => setToast({ text, tone, id: Date.now() }), []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const view = toast && (
    <div className={`set-toast ${toast.tone}`} role="status" key={toast.id}>
      <Icon name={toast.tone === "error" ? "alert" : "check"} size={16} />
      {toast.text}
    </div>
  );
  return [view, notify];
}
