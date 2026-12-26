import { useEffect } from "react";
import { go } from "../lib/route";

// a page that isn't there (or isn't for this admin) opens another one
export default function Elsewhere({ to }) {
  useEffect(() => go(to, { replace: true }), [to]);
  return null;
}
