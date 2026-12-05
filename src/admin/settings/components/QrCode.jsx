import { useMemo } from "react";
import { qrGrid, qrPath } from "../lib/qr";

// A QR code for `text`, drawn as crisp SVG (black on white, as scanners expect, in both themes).
export default function QrCode({ text, label }) {
  const { size, d } = useMemo(() => {
    const grid = qrGrid(text);
    return { size: grid.size + 8, d: qrPath(grid) };
  }, [text]);

  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
