'use client';

import html2canvas from 'html2canvas';

export function exportPNG(id: string, filename: string = 'chess-position') {
  const node = document.getElementById(id);
  if (!node) return;

  html2canvas(node, {
    backgroundColor: null,
    scale: 2, // Higher quality
  }).then(canvas => {
    const link = document.createElement('a');
    link.download = `${filename}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  });
}
