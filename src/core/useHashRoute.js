import { useEffect, useState } from "react";

// Returns the current URL hash ("" or "#/dashboard"…) and re-renders when it changes.
export default function useHashRoute() {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return hash;
}
