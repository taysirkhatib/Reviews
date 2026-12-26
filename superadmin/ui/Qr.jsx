import { useMemo } from "react";
import { qrGrid, qrPath } from "../../src/core/qrCard";
import { ERRORS } from "../lib/errors";
import { toast } from "./Toast";

// A QR CODE on the page
const QUIET = 2; // the empty squares around it: the white box it sits in does the rest
export default function Qr({ text }) {
  const { size, d } = useMemo(() => {
    const grid = qrGrid(text);
    return { size: grid.size + 2 * QUIET, d: qrPath(grid, QUIET) };
  }, [text]);
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" role="img" aria-label="QR code">
      <path d={d} />
    </svg>
  );
}

// puts a text on the clipboard, and says so
export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied");
  } catch {
    toast(ERRORS.copy);
  }
}
