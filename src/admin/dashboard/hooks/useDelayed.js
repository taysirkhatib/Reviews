import { useEffect, useState } from "react";

// True only once `active` has stayed true for `delay` ms, so fast loads never flash a placeholder.
export default function useDelayed(active, delay = 250) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!active) {
      setShown(false);
      return undefined;
    }
    const timer = setTimeout(() => setShown(true), delay);
    return () => clearTimeout(timer);
  }, [active, delay]);

  return active && shown;
}
