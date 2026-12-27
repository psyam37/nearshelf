// A made-up UK medicine pack, drawn in code: no real brand, and the codes on it
// are patterns, not real product codes. Decorative, so hidden from screen readers.

import type { ReactNode } from "react";

/** Where the two codes sit on the drawing, so a highlight can frame them. */
export const PACK_CODES = {
  barcode: { x: 24, y: 112, width: 92, height: 34 },
  square: { x: 194, y: 104, width: 42, height: 42 },
};

const BAR_WIDTHS = [
  2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 1, 3, 2, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2,
];
const CELLS = 14;

/** Dark bars and light gaps in turn, scaled to fill the barcode's width. */
function bars() {
  const total = BAR_WIDTHS.reduce((sum, w) => sum + w, 0);
  const scale = PACK_CODES.barcode.width / total;
  let x = PACK_CODES.barcode.x;
  return BAR_WIDTHS.flatMap((w, i) => {
    const bar = { x: Number(x.toFixed(2)), width: Number((w * scale).toFixed(2)) };
    x += w * scale;
    return i % 2 === 0 ? [bar] : [];
  });
}

/** Looks like a Data Matrix: solid left and bottom edges, dotted top and right. */
function cells() {
  let path = "";
  for (let row = 0; row < CELLS; row++) {
    for (let col = 0; col < CELLS; col++) {
      const edge = col === 0 || row === CELLS - 1;
      const dotted = (row === 0 && col % 2 === 0) || (col === CELLS - 1 && row % 2 === 1);
      const inside = row > 0 && col < CELLS - 1 && (row * 7 + col * 11 + row * col * 3) % 5 < 2;
      if (edge || dotted || inside) path += `M${col} ${row}h1v1h-1z`;
    }
  }
  return path;
}

const BARS = bars();
const CELL_PATH = cells();

export function PackArt({ className, children }: { className?: string; children?: ReactNode }) {
  const { barcode, square } = PACK_CODES;
  return (
    <svg viewBox="0 0 284 170" aria-hidden className={className}>
      {/* Top and side of the box, for depth */}
      <path d="M10 24 30 8h244l-22 16Z" fill="#e3eeea" />
      <path d="M252 24 274 8v134l-22 18Z" fill="#c4d9d3" />
      <path d="M252 78 274 62v18l-22 16Z" fill="#1f7a73" />
      {/* Front */}
      <rect x="10" y="24" width="242" height="136" rx="2" fill="#fff" />
      <rect x="10" y="78" width="242" height="18" fill="#2b918a" />
      <g fill="#0e1d17" fontFamily="var(--font-geist-sans), sans-serif">
        <text x="24" y="50" fontSize="21" fontWeight="700" letterSpacing="-.4">
          Sertraline
        </text>
        <text x="24" y="68" fontSize="12.5" fontWeight="500">
          50mg tablets
        </text>
        <text x="236" y="68" fontSize="11" textAnchor="end" fill="#57625d">
          28 tablets
        </text>
        <text x="24" y="91" fontSize="9.5" fontWeight="600" fill="#fff">
          For oral use
        </text>
      </g>
      <g>
        <rect x="211" y="35" width="25" height="14" rx="1" fill="none" stroke="#0e1d17" />
        <text
          x="223.5"
          y="45.5"
          fontSize="9"
          fontWeight="700"
          textAnchor="middle"
          fill="#0e1d17"
          fontFamily="var(--font-geist-sans), sans-serif"
        >
          POM
        </text>
      </g>
      <g fill="#0e1d17">
        {BARS.map((bar) => (
          <rect key={bar.x} x={bar.x} y={barcode.y} width={bar.width} height={barcode.height} />
        ))}
        <path
          d={CELL_PATH}
          transform={`translate(${square.x} ${square.y}) scale(${square.width / CELLS})`}
          shapeRendering="crispEdges"
        />
      </g>
      {children}
    </svg>
  );
}
