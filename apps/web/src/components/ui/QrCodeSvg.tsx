// Fecha y hora: 2026-11-28 11:25:00-04:00
// Componente QR visual limpio (soporta imagen real qrDataUrl desde servidor Baileys o matriz SVG determinística)

import React from 'react';

interface QrCodeSvgProps {
  value: string;
  dataUrl?: string | null;
  size?: number;
  label?: string;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, dataUrl, size = 188, label = 'Código QR' }) => {
  if (dataUrl) {
    return (
      <div className="inline-flex flex-col items-center p-3 bg-white rounded-2xl border border-border shadow-sm">
        <img src={dataUrl} alt={label} width={size} height={size} className="rounded-lg" />
      </div>
    );
  }

  const gridSize = 21;
  const seed = hashSeed(value || 'aiposts');
  const cells: Array<{ x: number; y: number }> = [];

  const isFinder = (x: number, y: number): boolean => {
    const inBox = (bx: number, by: number) => x >= bx && x < bx + 7 && y >= by && y < by + 7;
    return inBox(0, 0) || inBox(gridSize - 7, 0) || inBox(0, gridSize - 7);
  };

  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      if (isFinder(x, y)) continue;
      const bit = ((seed ^ Math.imul(x + 17, 73856093) ^ Math.imul(y + 31, 19349663)) >>> 0) % 5;
      if (bit === 0 || bit === 2) {
        cells.push({ x, y });
      }
    }
  }

  const renderFinder = (ox: number, oy: number) => (
    <g key={`f-${ox}-${oy}`}>
      <rect x={ox} y={oy} width={7} height={7} rx={1.2} fill="#11101B" />
      <rect x={ox + 1} y={oy + 1} width={5} height={5} rx={0.8} fill="#FFFFFF" />
      <rect x={ox + 2} y={oy + 2} width={3} height={3} rx={0.5} fill="#7C3AED" />
    </g>
  );

  return (
    <div className="inline-flex flex-col items-center p-3 bg-white rounded-2xl border border-border shadow-sm">
      <svg
        width={size}
        height={size}
        viewBox={`-1 -1 ${gridSize + 2} ${gridSize + 2}`}
        role="img"
        aria-label={label}
      >
        <rect x={-1} y={-1} width={gridSize + 2} height={gridSize + 2} fill="#FFFFFF" />
        {renderFinder(0, 0)}
        {renderFinder(gridSize - 7, 0)}
        {renderFinder(0, gridSize - 7)}
        {cells.map((c) => (
          <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={0.92} height={0.92} rx={0.2} fill="#11101B" />
        ))}
      </svg>
    </div>
  );
};
